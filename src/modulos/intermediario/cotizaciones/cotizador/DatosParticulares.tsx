import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AvisoError, Boton, Campo, Esqueleto, Selector, useCambiosSinGuardar } from '../../../../compartido/ui'
import { guardarDatos, obtenerDatos, obtenerListasDato } from './api'
import { leerError, type ErrorMostrable } from './errores'
import type { CampoDato, FormularioDatos, Opcion } from './tipos'

/** El servidor devuelve fechas como dd/MM/yyyy; el input date usa yyyy-MM-dd. */
export function aFechaInput(v: string | null): string {
  if (!v) return ''
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(v)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : ''
}

const OPCIONALES = new Set(['CAMPO29'])
const etiqueta = (c: CampoDato) => (OPCIONALES.has(c.id) ? `${c.etiqueta} (opcional)` : c.etiqueta)

/** Las mismas reglas de formato que aplica el servidor, para avisar al salir del campo y no recién al guardar. */
export function validarCampo(c: CampoDato, valor: string): string | null {
  const v = valor.trim()
  if (!v) return null
  if (/[;|]/.test(v)) return 'Contiene caracteres no permitidos.'
  if (c.tipo === 'numero') {
    if (!/^[+-]?\d+(\.\d+)?$/.test(v)) return 'Escribe un número (usa punto para los decimales).'
    const [ent, dec = ''] = v.replace(/^[+-]/, '').split('.')
    if (ent.length > Math.max(1, c.longitud) || dec.length > c.decimales)
      return c.decimales > 0 ? `Máximo ${c.longitud} dígitos y ${c.decimales} decimales.` : `Máximo ${c.longitud} dígitos, sin decimales.`
  }
  if (c.tipo === 'texto' && c.longitud > 0 && v.length > c.longitud) return `Máximo ${c.longitud} caracteres.`
  if (c.tipo === 'fecha' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number(v.slice(0, 4)) < 1900)) return 'Fecha no válida.'
  return null
}

/** Padres de cada campo: los que lo nombran en `dependientes`. */
function padresDe(campos: CampoDato[]) {
  const r: Record<string, string[]> = {}
  for (const c of campos) r[c.id] = campos.filter(p => p.dependientes.includes(c.id)).map(p => p.id)
  return r
}

/** Dependientes directos e indirectos (si cambia la marca, se limpian modelo y versión). */
function descendientes(campos: CampoDato[], id: string): string[] {
  const porId = new Map(campos.map(c => [c.id, c]))
  const vistos = new Set<string>()
  const pila = [...(porId.get(id)?.dependientes ?? [])]
  while (pila.length) {
    const d = pila.pop()!
    if (vistos.has(d)) continue
    vistos.add(d)
    pila.push(...(porId.get(d)?.dependientes ?? []))
  }
  return [...vistos]
}

export type ManejadorDatos = {
  /** Guarda si hace falta; true = quedó guardado (o no había nada que guardar). */
  guardar: () => Promise<boolean>
  tieneCambios: () => boolean
}

export type FuenteDatosParticulares = {
  obtener: () => Promise<FormularioDatos>
  guardar: (valores: Record<string, string>) => Promise<FormularioDatos>
  listas: (campos: string[], valores: Record<string, string>) => Promise<Record<string, Opcion[]>>
}

type Props = {
  idepol?: number
  fuente?: FuenteDatosParticulares
  certificado: number
  /** false = certificado nuevo (aún no existe en la cotización). */
  existente: boolean
  alGuardar: () => void | Promise<unknown>
  /** Certificado del que se pueden copiar los datos (al agregar uno nuevo). */
  copiarDe?: number
}

/**
 * Formulario dinámico del certificado. Llega completo (campos + listas) en una solicitud; al cambiar un campo
 * se piden juntas las listas que dependen de él (D-21). El paso guarda al presionar «Siguiente».
 */
export const DatosParticulares = forwardRef<ManejadorDatos, Props>(function DatosParticulares({ idepol, certificado, existente, alGuardar, copiarDe, fuente }, ref) {
  const [campos, setCampos] = useState<CampoDato[] | null>(null)
  const [existe, setExiste] = useState(false)
  const [valores, setValores] = useState<Record<string, string>>({})
  const [iniciales, setIniciales] = useState<Record<string, string>>({})
  const [listas, setListas] = useState<Record<string, Opcion[]>>({})
  const [cargandoListas, setCargandoListas] = useState<Set<string>>(new Set())
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<ErrorMostrable>('')
  const [guardando, setGuardando] = useState(false)
  const [copiando, setCopiando] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const valoresRef = useRef(valores)
  valoresRef.current = valores

  const padres = useMemo(() => (campos ? padresDe(campos) : {}), [campos])
  const listosPara = useCallback((ids: string[], v: Record<string, string>) =>
    ids.filter(id => campos?.find(c => c.id === id)?.tipo === 'lista' && (padres[id] ?? []).every(p => (v[p] ?? '').trim() !== '')), [campos, padres])

  /** Pide juntas las listas indicadas; si alguna queda con una sola opción y está vacía, la elige y sigue con sus dependientes. */
  const cargarListas = useCallback(async (ids: string[], v: Record<string, string>, profundidad = 0): Promise<void> => {
    if (!ids.length || profundidad > 5) return
    setCargandoListas(s => new Set([...s, ...ids]))
    try {
      const r = await (fuente ? fuente.listas(ids, v) : obtenerListasDato(idepol!, ids, v))
      setListas(l => ({ ...l, ...r }))
      const unicas = ids.filter(id => (r[id]?.length ?? 0) === 1 && !(v[id] ?? '').trim())
      if (unicas.length && campos) {
        const nuevos = { ...valoresRef.current }
        for (const id of unicas) nuevos[id] = r[id][0].codigo
        setValores(nuevos)
        await cargarListas(listosPara(unicas.flatMap(id => campos.find(c => c.id === id)?.dependientes ?? []), nuevos), nuevos, profundidad + 1)
      }
    } catch (e) { setError(leerError(e, 'No pudimos cargar las opciones.')) } finally {
      setCargandoListas(s => { const n = new Set(s); ids.forEach(i => n.delete(i)); return n })
    }
  }, [fuente, idepol, campos, listosPara])

  const aplicarFormulario = useCallback((f: { campos: CampoDato[]; existe: boolean; listas?: Record<string, Opcion[]> | null }, comoIniciales: boolean) => {
    const v: Record<string, string> = {}
    for (const c of f.campos) v[c.id] = c.tipo === 'fecha' ? aFechaInput(c.valor) : c.valor ?? ''
    setCampos(f.campos); setExiste(f.existe); setValores(v); setListas(f.listas ?? {})
    if (comoIniciales) setIniciales(v)
    return v
  }, [])

  useEffect(() => {
    let vivo = true
    setCampos(null); setErrores({}); setError('')
    ;(fuente ? fuente.obtener() : obtenerDatos(idepol!, existente ? certificado : undefined))
      .then(f => { if (vivo) aplicarFormulario(f, true) })
      .catch(e => vivo && setError(leerError(e, 'No pudimos abrir los datos particulares.')))
    return () => { vivo = false }
  }, [fuente, idepol, certificado, existente, aplicarFormulario])

  const cambiar = (c: CampoDato, valor: string) => {
    const nuevos = { ...valoresRef.current, [c.id]: valor }
    const limpiar = descendientes(campos ?? [], c.id)
    for (const d of limpiar) nuevos[d] = ''
    setValores(nuevos)
    setErrores(e => { const r = { ...e }; delete r[c.id]; return r })
    if (limpiar.length) setListas(l => { const r = { ...l }; for (const d of limpiar) delete r[d]; return r })
    void cargarListas(listosPara(c.dependientes, nuevos), nuevos)
  }

  const alSalir = (c: CampoDato) => {
    const e = validarCampo(c, valoresRef.current[c.id] ?? '')
    setErrores(prev => { const r = { ...prev }; if (e) r[c.id] = e; else delete r[c.id]; return r })
  }

  const enfocarPrimerError = (ids: string[]) => {
    requestAnimationFrame(() => {
      const el = ids.map(id => raiz.current?.querySelector<HTMLElement>(`[data-campo="${id}"] input, [data-campo="${id}"] select`)).find(Boolean)
      el?.focus(); el?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    })
  }

  const tieneCambios = useCallback(() => !!campos && (!existe || campos.some(c => (valoresRef.current[c.id] ?? '') !== (iniciales[c.id] ?? ''))), [campos, existe, iniciales])

  const guardar = useCallback(async (): Promise<boolean> => {
    if (!campos) return false
    if (!tieneCambios()) return true
    // Primero lo que se puede revisar aquí: obligatorios y formato.
    const locales: Record<string, string> = {}
    for (const c of campos) {
      const v = valoresRef.current[c.id] ?? ''
      if (!v.trim() && !OPCIONALES.has(c.id)) locales[c.id] = 'Este dato es obligatorio.'
      else { const e = validarCampo(c, v); if (e) locales[c.id] = e }
    }
    const orden = campos.map(c => c.id)
    if (Object.keys(locales).length) {
      const n = Object.keys(locales).length
      setErrores(locales)
      setError({ mensaje: n === 1 ? 'Falta un dato por completar o corregir.' : `Faltan ${n} datos por completar o corregir.`, sugerencia: 'Están marcados en rojo; te llevamos al primero.', referencia: null, codigo: null, reintentable: false, campos: locales })
      enfocarPrimerError(orden.filter(id => locales[id]))
      return false
    }
    setGuardando(true); setError(''); setErrores({})
    try {
      const f = await (fuente ? fuente.guardar(valoresRef.current) : guardarDatos(idepol!, certificado, valoresRef.current))
      aplicarFormulario(f, true)
      await alGuardar()
      return true
    } catch (e) {
      const r = leerError(e, 'No pudimos guardar los datos.')
      const porCampo: Record<string, string> = {}
      for (const [k, v] of Object.entries(r.campos)) porCampo[k.toUpperCase()] = v
      setError(r); setErrores(porCampo)
      enfocarPrimerError(orden.filter(id => porCampo[id]))
      return false
    } finally { setGuardando(false) }
  }, [fuente, campos, tieneCambios, idepol, certificado, aplicarFormulario, alGuardar])

  useImperativeHandle(ref, () => ({ guardar, tieneCambios }), [guardar, tieneCambios])
  // Aviso al salir solo si el usuario escribió algo desde la última vez que se guardó.
  const modificado = !!campos && campos.some(c => (valores[c.id] ?? '') !== (iniciales[c.id] ?? ''))
  useCambiosSinGuardar(`datos-${idepol}-${certificado}`, modificado, guardar)

  const copiar = async () => {
    if (!copiarDe || !campos) return
    setCopiando(true)
    try {
      const f = await obtenerDatos(idepol!, copiarDe)
      const v = { ...valoresRef.current }
      for (const c of f.campos) if (campos.some(x => x.id === c.id)) v[c.id] = c.tipo === 'fecha' ? aFechaInput(c.valor) : c.valor ?? ''
      setValores(v); setErrores({})
      await cargarListas(listosPara(campos.filter(c => c.tipo === 'lista').map(c => c.id), v), v)
    } catch (e) { setError(leerError(e, 'No pudimos copiar los datos.')) } finally { setCopiando(false) }
  }

  if (!campos) return error ? <AvisoError error={error} /> : <Esqueleto alto={160} />
  const requeridos = campos.filter(c => !OPCIONALES.has(c.id))
  const llenos = requeridos.filter(c => (valores[c.id] ?? '').trim() !== '').length
  const nombre = (id: string) => campos.find(c => c.id === id)?.etiqueta ?? id

  return (
    <div ref={raiz}>
      <AvisoError error={error} />
      <div className="avance-form" role="status">
        <span>{llenos} de {requeridos.length} datos completos</span>
        <span className="pasos-barra"><span style={{ width: `${requeridos.length ? (llenos / requeridos.length) * 100 : 0}%` }} /></span>
        {copiarDe && !existe && <Boton variante="texto" cargando={copiando} onClick={copiar}>Copiar datos del certificado {copiarDe}</Boton>}
      </div>
      <div className="rejilla">
        {campos.map(c => {
          const err = errores[c.id]
          let control
          if (c.tipo === 'lista') {
            const faltan = (padres[c.id] ?? []).filter(p => !(valores[p] ?? '').trim())
            const cargando = cargandoListas.has(c.id)
            control = <Selector etiqueta={etiqueta(c)} opciones={listas[c.id] ?? []} valor={valores[c.id] ?? ''} alCambiar={v => cambiar(c, v)} error={err}
              disabled={faltan.length > 0 || cargando} placeholder={cargando ? 'Cargando opciones…' : 'Selecciona…'}
              ayuda={faltan.length ? `Elige primero ${faltan.map(nombre).join(' y ')}.` : undefined} />
          } else if (c.tipo === 'fecha') {
            control = <Campo etiqueta={etiqueta(c)} type="date" value={valores[c.id] ?? ''} error={err} onChange={e => cambiar(c, e.target.value)} onBlur={() => alSalir(c)} />
          } else if (c.tipo === 'numero') {
            control = <Campo etiqueta={etiqueta(c)} inputMode="decimal" value={valores[c.id] ?? ''} error={err} onBlur={() => alSalir(c)}
              ayuda={c.decimales > 0 ? `Hasta ${c.decimales} decimales` : undefined} onChange={e => cambiar(c, e.target.value)} />
          } else {
            control = <Campo etiqueta={etiqueta(c)} maxLength={c.longitud || undefined} value={valores[c.id] ?? ''} error={err} onBlur={() => alSalir(c)} onChange={e => cambiar(c, e.target.value)} />
          }
          return <div key={c.id} data-campo={c.id}>{control}</div>
        })}
      </div>
      {guardando && <p className="texto-suave" role="status"><span className="girando" aria-hidden="true" /> Guardando…</p>}
    </div>
  )
})
