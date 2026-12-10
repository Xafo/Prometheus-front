import { useEffect, useState } from 'react'
import { AvisoError, Boton, Campo, Selector, useCambiosSinGuardar, useToast } from '../../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import * as api from './api'
import { TIPOS_DATO, codigoDesde, type Catalogo, type Plan, type PlanCampo, type TipoDato } from './tipos'

type Nuevo = { etiqueta: string; tipoDato: TipoDato; opciones: string; minimo: string; maximo: string }
const nuevoVacio: Nuevo = { etiqueta: '', tipoDato: 'Texto', opciones: '', minimo: '', maximo: '' }
const textoTipo = (t: TipoDato) => TIPOS_DATO.find(x => x.valor === t)?.texto ?? t

type Props = { plan: Plan; catalogo: Catalogo; alRecargar: () => Promise<unknown>; alCatalogo: () => Promise<unknown> }

/** Datos que pide el formulario del plan: orden, obligatorios, visibles y cuáles usa la tarifa. Crea campos nuevos. */
export function CamposPlan({ plan, catalogo, alRecargar, alCatalogo }: Props) {
  const toast = useToast()
  const [campos, setCampos] = useState<PlanCampo[]>(plan.campos)
  const [sucio, setSucio] = useState(false)
  const [error, setError] = useState<ErrorMostrable>('')
  const [errorNuevo, setErrorNuevo] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [agregar, setAgregar] = useState('')
  const [nuevo, setNuevo] = useState<Nuevo>(nuevoVacio)

  useEffect(() => { setCampos(plan.campos); setSucio(false) }, [plan])

  const cambiar = (c: PlanCampo[]) => { setCampos(c.map((x, i) => ({ ...x, orden: i + 1 }))); setSucio(true) }
  const marcar = (i: number, parcial: Partial<PlanCampo>) => {
    const x = { ...campos[i], ...parcial }
    // La tarifa necesita el dato siempre: si lo usa, es visible y obligatorio.
    if (parcial.usaTarificacion) { x.requerido = true; x.visible = true }
    if (parcial.requerido === false || parcial.visible === false) x.usaTarificacion = false
    cambiar(campos.map((y, j) => (j === i ? x : y)))
  }
  const mover = (i: number, d: -1 | 1) => { const c = [...campos];[c[i], c[i + d]] = [c[i + d], c[i]]; cambiar(c) }

  const guardar = async () => {
    setOcupado('guardar'); setError('')
    try { await api.actualizarCampos(plan.codigo, campos); setSucio(false); await alRecargar(); toast('Campos del plan guardados.', 'exito'); return true }
    catch (e) { setError(leerError(e, 'No pudimos guardar los campos.')); return false }
    finally { setOcupado(null) }
  }
  useCambiosSinGuardar('cp-campos', sucio, guardar)

  /**
   * Agrega campos al plan y los guarda en el acto (antes quedaban solo en pantalla hasta «Guardar campos del plan»
   * y, si se cambiaba de pestaña o de plan, el campo nunca llegaba al formulario público).
   */
  const agregarYGuardar = async (nuevos: PlanCampo[]) => {
    const lista = [...campos, ...nuevos].map((x, i) => ({ ...x, orden: i + 1 }))
    await api.actualizarCampos(plan.codigo, lista)
    setCampos(lista); setSucio(false)
    await alRecargar()
  }

  const agregarExistente = async () => {
    if (!agregar) return
    setOcupado('agregar'); setError('')
    try {
      await agregarYGuardar([{ campo: agregar, orden: 0, requerido: false, visible: true, usaTarificacion: false }])
      toast(`«${def(agregar)?.etiqueta ?? agregar}» agregado al formulario de ${plan.nombre}.`, 'exito')
      setAgregar('')
    } catch (e) { setError(leerError(e, 'No pudimos agregar el campo.')) } finally { setOcupado(null) }
  }

  const crear = async () => {
    setErrorNuevo('')
    const opciones = nuevo.opciones.split(',').map(o => o.trim()).filter(Boolean)
    const etiqueta = nuevo.etiqueta.trim()
    const codigo = codigoDesde(etiqueta)
    if (!etiqueta) { setErrorNuevo('Escribe la etiqueta del campo.'); return }
    if (!/^[A-Z]/.test(codigo)) { setErrorNuevo('La etiqueta debe tener al menos una letra.'); return }
    if (nuevo.tipoDato === 'Lista' && opciones.length === 0) { setErrorNuevo('Escribe al menos una opción, separadas por comas.'); return }
    if (new Set(opciones.map(codigoDesde)).size !== opciones.length) { setErrorNuevo('Hay opciones repetidas.'); return }
    const numero = (v: string) => (v.trim() === '' ? null : Number(v))
    const minimo = nuevo.tipoDato === 'Numero' ? numero(nuevo.minimo) : null
    const maximo = nuevo.tipoDato === 'Numero' ? numero(nuevo.maximo) : null
    if (minimo !== null && maximo !== null && minimo > maximo) { setErrorNuevo('El máximo debe ser mayor que el mínimo.'); return }
    const existente = catalogo.campos.find(c => c.codigo === codigo)
    if (existente) {
      setErrorNuevo(campos.some(pc => pc.campo === codigo)
        ? `«${existente.etiqueta}» ya está en el formulario de este plan.`
        : `Ya existe el campo «${existente.etiqueta}» (${codigo}) en el catálogo: agrégalo con «Agregar un campo existente».`)
      return
    }
    setOcupado('crear')
    try {
      let codigoLista: string | null = null
      if (nuevo.tipoDato === 'Lista') {
        // Si la lista ya existe (p. ej. un intento anterior que falló al crear el campo) y tiene las mismas opciones, se reutiliza.
        const previa = catalogo.listas.find(l => l.codigo === codigo)
        const mismas = (l: typeof previa) => !!l && l.items.length === opciones.length && l.items.every(i => opciones.some(o => codigoDesde(o) === i.codigo))
        if (previa && !mismas(previa)) { setErrorNuevo(`Ya existe una lista ${codigo} con otras opciones. Usa otra etiqueta.`); return }
        codigoLista = previa?.codigo
          ?? (await api.crearLista({ codigo, nombre: etiqueta, items: opciones.map(o => ({ codigo: codigoDesde(o), etiqueta: o })) })).codigo
      }
      const creado = await api.crearCampo({ codigo, etiqueta, tipoDato: nuevo.tipoDato, lista: codigoLista, valorMinimo: minimo, valorMaximo: maximo })
      await alCatalogo()
      await agregarYGuardar([{ campo: creado.codigo, orden: 0, requerido: false, visible: true, usaTarificacion: false }])
      setNuevo(nuevoVacio)
      toast(`Campo «${creado.etiqueta}» creado y agregado al formulario de ${plan.nombre}.`, 'exito')
    } catch (e) { setErrorNuevo(leerError(e, 'No pudimos crear el campo.')); await alCatalogo().catch(() => undefined) } finally { setOcupado(null) }
  }

  const def = (codigo: string) => catalogo.campos.find(c => c.codigo === codigo)
  const disponibles = catalogo.campos.filter(c => c.activo && !campos.some(pc => pc.campo === c.codigo))

  return (
    <div className="mcp-campos">
      <AvisoError error={error} />
      <section aria-labelledby="t-campos">
        <h2 id="t-campos">Formulario de {plan.nombre}</h2>
        <p className="texto-suave">Estos son los datos que se piden al cotizar, en este orden. «Usa la tarifa» marca los que la tarifa necesita: siempre se piden.</p>
        <div className="tabla-simple-envoltura">
          <table className="tabla-simple">
            <thead><tr><th>Orden</th><th>Campo</th><th>Tipo</th><th>Obligatorio</th><th>Visible</th><th>Usa la tarifa</th><th><span className="solo-lectores">Acciones</span></th></tr></thead>
            <tbody>
              {campos.length === 0 && <tr><td colSpan={7} className="texto-suave">Este plan aún no pide ningún dato. Agrega campos abajo.</td></tr>}
              {campos.map((pc, i) => {
                const d = def(pc.campo)
                const nombre = d?.etiqueta ?? pc.campo
                return (
                  <tr key={pc.campo}>
                    <td className="mcp-orden">
                      <Boton variante="texto" aria-label={`Subir ${nombre}`} disabled={i === 0} onClick={() => mover(i, -1)}>↑</Boton>
                      <Boton variante="texto" aria-label={`Bajar ${nombre}`} disabled={i === campos.length - 1} onClick={() => mover(i, 1)}>↓</Boton>
                    </td>
                    <td>{nombre}<div className="texto-suave mcp-codigo">{pc.campo}</div></td>
                    <td>{d ? textoTipo(d.tipoDato) : '—'}</td>
                    <td><input type="checkbox" aria-label={`${nombre}: obligatorio`} checked={pc.requerido} onChange={e => marcar(i, { requerido: e.target.checked })} /></td>
                    <td><input type="checkbox" aria-label={`${nombre}: visible`} checked={pc.visible} onChange={e => marcar(i, { visible: e.target.checked })} /></td>
                    <td><input type="checkbox" aria-label={`${nombre}: usa la tarifa`} checked={pc.usaTarificacion} onChange={e => marcar(i, { usaTarificacion: e.target.checked })} /></td>
                    <td><Boton variante="texto" onClick={() => cambiar(campos.filter((_, j) => j !== i))}>Quitar</Boton></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="mcp-fila">
          <Selector etiqueta="Agregar un campo existente" valor={agregar} alCambiar={setAgregar} placeholder={disponibles.length ? 'Elige un campo…' : 'No hay más campos en el catálogo'}
            opciones={disponibles.map(c => ({ codigo: c.codigo, descripcion: `${c.etiqueta} (${textoTipo(c.tipoDato)})` }))} />
          <Boton variante="secundario" disabled={!agregar || !!ocupado} cargando={ocupado === 'agregar'} onClick={() => void agregarExistente()}>Agregar</Boton>
        </div>
        <div className="acciones-paso">
          <Boton className="empuja" cargando={ocupado === 'guardar'} disabled={!sucio || !!ocupado} onClick={() => void guardar()}>Guardar campos del plan</Boton>
        </div>
      </section>

      <section aria-labelledby="t-campo-nuevo" className="tarjeta mcp-nuevo">
        <h3 id="t-campo-nuevo">Crear un campo nuevo</h3>
        <p className="texto-suave">Se agrega al formulario de {plan.nombre} (opcional; márcalo obligatorio arriba si hace falta) y queda en el catálogo para los demás planes. Para que cambie la prima, úsalo en un paso de la tarifa y publica la versión.</p>
        <AvisoError error={errorNuevo} />
        <div className="rejilla-cp">
          <Campo etiqueta="Etiqueta" value={nuevo.etiqueta} maxLength={80} placeholder="Ej. Número de chasis" onChange={e => setNuevo({ ...nuevo, etiqueta: e.target.value })} />
          <Selector etiqueta="Tipo de dato" valor={nuevo.tipoDato} alCambiar={v => setNuevo({ ...nuevo, tipoDato: (v || 'Texto') as TipoDato })}
            opciones={TIPOS_DATO.map(t => ({ codigo: t.valor, descripcion: t.texto }))} />
          {nuevo.tipoDato === 'Lista' && (
            <Campo etiqueta="Opciones" value={nuevo.opciones} ayuda="Separa cada opción con una coma." placeholder="Ej. Turismo, Camioneta, Pick up" onChange={e => setNuevo({ ...nuevo, opciones: e.target.value })} />
          )}
          {nuevo.tipoDato === 'Numero' && <>
            <Campo etiqueta="Mínimo (opcional)" type="number" value={nuevo.minimo} onChange={e => setNuevo({ ...nuevo, minimo: e.target.value })} />
            <Campo etiqueta="Máximo (opcional)" type="number" value={nuevo.maximo} onChange={e => setNuevo({ ...nuevo, maximo: e.target.value })} />
          </>}
        </div>
        <div className="acciones-paso"><Boton className="empuja" variante="secundario" cargando={ocupado === 'crear'} disabled={!!ocupado && ocupado !== 'crear'} onClick={() => void crear()}>Crear y agregar al plan</Boton></div>
      </section>
    </div>
  )
}
