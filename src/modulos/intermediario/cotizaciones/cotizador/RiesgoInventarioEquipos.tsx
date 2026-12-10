import { useEffect, useState } from 'react'
import { AvisoError, Boton, Campo, Esqueleto, Modal, Selector } from '../../../../compartido/ui'
import { dinero } from '../../../../compartido/formato/dinero'
import { agregarEquipo, agregarInventario, borrarEquipo, borrarInventario, listarEquipos, listarInventario, obtenerTiposEquipo, obtenerTiposInventario } from './api'
import { leerError, type ErrorMostrable } from './errores'
import type { Equipo, ItemInventario, Opcion } from './tipos'

const numero = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? NaN : Number(v))

export function RiesgoInventario({ idepol, certificado, plan }: { idepol: number; certificado: number; plan: string }) {
  const [items, setItems] = useState<ItemInventario[] | null>(null)
  const [tipos, setTipos] = useState<Opcion[]>([])
  const [grupo, setGrupo] = useState(''); const [nombre, setNombre] = useState(''); const [valor, setValor] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState(false)
  const [quitar, setQuitar] = useState<ItemInventario | null>(null)

  useEffect(() => {
    let vivo = true
    listarInventario(idepol, certificado).then(x => vivo && setItems(x)).catch(e => vivo && setError(leerError(e)))
    obtenerTiposInventario(plan).then(x => vivo && setTipos(x)).catch(() => {})
    return () => { vivo = false }
  }, [idepol, certificado, plan])

  const agregar = async () => {
    const e: Record<string, string> = {}
    if (!grupo) e.grupo = 'Elige el grupo.'
    if (nombre.trim().length < 1) e.nombre = 'Escribe el nombre.'
    const v = numero(valor)
    if (!(v > 0)) e.valor = 'El valor debe ser mayor que cero.'
    setErrores(e)
    if (Object.keys(e).length) return
    setOcupado(true); setError('')
    try {
      setItems(await agregarInventario(idepol, certificado, { grupo, descripcionGrupo: tipos.find(t => t.codigo === grupo)?.descripcion ?? '', nombre: nombre.trim(), valor: v }))
      setGrupo(''); setNombre(''); setValor('')
    } catch (err) { const r = leerError(err); setError(r); setErrores(r.campos) } finally { setOcupado(false) }
  }
  const borrar = async () => {
    if (!quitar) return
    setOcupado(true)
    try { setItems(await borrarInventario(idepol, certificado, quitar.id)) } catch (err) { setError(leerError(err)) } finally { setOcupado(false); setQuitar(null) }
  }

  return (
    <div>
      <AvisoError error={error} />
      {!items ? <Esqueleto alto={60} /> : items.length > 0 ? (
        <ul className="lista-simple" aria-label="Inventario registrado">
          {items.map(i => (
            <li key={i.id}>
              <div><strong>{i.nombre}</strong><span className="texto-suave sub">{i.tipo || i.descripcion}</span></div>
              <span>{dinero(i.valor)}</span>
              <Boton variante="texto" aria-label={`Quitar ${i.nombre}`} onClick={() => setQuitar(i)}>Quitar</Boton>
            </li>
          ))}
          <li className="total-fila"><span>Total</span><strong>{dinero(items.reduce((s, i) => s + i.valor, 0))}</strong></li>
        </ul>
      ) : <p className="texto-suave">Aún no agregas inventario.</p>}
      <h4>Agregar al inventario</h4>
      <div className="rejilla">
        <Selector etiqueta="Grupo" opciones={tipos} valor={grupo} alCambiar={setGrupo} error={errores.grupo} />
        <Campo etiqueta="Nombre" maxLength={100} value={nombre} error={errores.nombre} onChange={e => setNombre(e.target.value)} />
        <Campo etiqueta="Valor" inputMode="decimal" value={valor} error={errores.valor} onChange={e => setValor(e.target.value)} />
      </div>
      <Boton variante="secundario" cargando={ocupado} onClick={agregar}>Agregar</Boton>
      {quitar && (
        <Modal titulo="Quitar del inventario" alCerrar={() => setQuitar(null)} acciones={<><Boton variante="texto" onClick={() => setQuitar(null)}>Cancelar</Boton><Boton cargando={ocupado} onClick={borrar}>Quitar</Boton></>}>
          <p>¿Quitar “{quitar.nombre}” del inventario?</p>
        </Modal>
      )}
    </div>
  )
}

export function RiesgoEquipos({ idepol, certificado }: { idepol: number; certificado: number }) {
  const [items, setItems] = useState<Equipo[] | null>(null)
  const [tipos, setTipos] = useState<Opcion[]>([])
  const [f, setF] = useState({ marca: '', modelo: '', anio: '', serie: '', suma: '', tipo: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState(false)
  const [quitar, setQuitar] = useState<Equipo | null>(null)
  const poner = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v }))

  useEffect(() => {
    let vivo = true
    listarEquipos(idepol, certificado).then(x => vivo && setItems(x)).catch(e => vivo && setError(leerError(e)))
    obtenerTiposEquipo().then(x => vivo && setTipos(x)).catch(() => {})
    return () => { vivo = false }
  }, [idepol, certificado])

  const agregar = async () => {
    const e: Record<string, string> = {}
    if (!f.marca.trim()) e.marca = 'Escribe la marca.'
    if (!f.modelo.trim()) e.modelo = 'Escribe el modelo.'
    if (!/^\d{4}$/.test(f.anio)) e.anio = 'Año de 4 dígitos.'
    if (!f.serie.trim()) e.serie = 'Escribe la serie.'
    const s = numero(f.suma)
    if (!(s > 0)) e.sumaAsegurada = 'La suma debe ser mayor que cero.'
    if (!f.tipo) e.tipo = 'Elige el tipo.'
    setErrores(e)
    if (Object.keys(e).length) return
    setOcupado(true); setError('')
    try {
      setItems(await agregarEquipo(idepol, certificado, { marca: f.marca.trim(), modelo: f.modelo.trim(), anio: f.anio, serie: f.serie.trim(), sumaAsegurada: s, tipo: f.tipo }))
      setF({ marca: '', modelo: '', anio: '', serie: '', suma: '', tipo: '' })
    } catch (err) { const r = leerError(err); setError(r); setErrores(r.campos) } finally { setOcupado(false) }
  }
  const borrar = async () => {
    if (!quitar) return
    setOcupado(true)
    try { setItems(await borrarEquipo(idepol, certificado, quitar.id)) } catch (err) { setError(leerError(err)) } finally { setOcupado(false); setQuitar(null) }
  }

  return (
    <div>
      <AvisoError error={error} />
      {!items ? <Esqueleto alto={60} /> : items.length > 0 ? (
        <ul className="lista-simple" aria-label="Equipos registrados">
          {items.map(i => (
            <li key={i.id}>
              <div><strong>{i.marca} {i.modelo}</strong><span className="texto-suave sub">{i.anio} · serie {i.serie}</span></div>
              <span>{dinero(Number(i.sumaAsegurada) || 0)}</span>
              <Boton variante="texto" aria-label={`Quitar ${i.marca} ${i.modelo}`} onClick={() => setQuitar(i)}>Quitar</Boton>
            </li>
          ))}
        </ul>
      ) : <p className="texto-suave">Aún no agregas equipos.</p>}
      <h4>Agregar equipo</h4>
      <div className="rejilla">
        <Campo etiqueta="Marca" maxLength={50} value={f.marca} error={errores.marca} onChange={e => poner('marca', e.target.value)} />
        <Campo etiqueta="Modelo" maxLength={50} value={f.modelo} error={errores.modelo} onChange={e => poner('modelo', e.target.value)} />
        <Campo etiqueta="Año" inputMode="numeric" maxLength={4} value={f.anio} error={errores.anio} onChange={e => poner('anio', e.target.value.replace(/\D/g, ''))} />
        <Campo etiqueta="Serie" maxLength={50} value={f.serie} error={errores.serie} onChange={e => poner('serie', e.target.value)} />
        <Campo etiqueta="Suma asegurada" inputMode="decimal" value={f.suma} error={errores.sumaAsegurada} onChange={e => poner('suma', e.target.value)} />
        <Selector etiqueta="Tipo de equipo" opciones={tipos} valor={f.tipo} alCambiar={v => poner('tipo', v)} error={errores.tipo} />
      </div>
      <Boton variante="secundario" cargando={ocupado} onClick={agregar}>Agregar equipo</Boton>
      {quitar && (
        <Modal titulo="Quitar equipo" alCerrar={() => setQuitar(null)} acciones={<><Boton variante="texto" onClick={() => setQuitar(null)}>Cancelar</Boton><Boton cargando={ocupado} onClick={borrar}>Quitar</Boton></>}>
          <p>¿Quitar {quitar.marca} {quitar.modelo} (serie {quitar.serie})?</p>
        </Modal>
      )}
    </div>
  )
}
