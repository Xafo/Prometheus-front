import { useEffect, useState } from 'react'
import { Boton } from '../../../../compartido/ui'
import { rangoDePreset } from './filtros'
import type { FiltrosBandeja as Filtros, OpcionesFiltro, Preset } from './tipos'

const PRESETS: { id: Exclude<Preset, 'personalizado'>; texto: string }[] = [
  { id: 'hoy', texto: 'Hoy' }, { id: '7', texto: '7 días' }, { id: '30', texto: '30 días' }, { id: 'mes', texto: 'Este mes' },
]

type Props = {
  filtros: Filtros
  opciones: OpcionesFiltro | null
  alCambiar: (cambios: Partial<Filtros>) => void
  alLimpiar: () => void
  hayFiltros: boolean
}

export function FiltrosBandeja({ filtros, opciones, alCambiar, alLimpiar, hayFiltros }: Props) {
  // La búsqueda espera a que se deje de escribir, para no consultar en cada letra.
  const [texto, setTexto] = useState(filtros.texto)
  useEffect(() => setTexto(filtros.texto), [filtros.texto])
  useEffect(() => {
    if (texto === filtros.texto) return
    const t = setTimeout(() => alCambiar({ texto, pagina: 1 }), 400)
    return () => clearTimeout(t)
  }, [texto, filtros.texto, alCambiar])

  const aplicarPreset = (id: Exclude<Preset, 'personalizado'>) => alCambiar({ preset: id, ...rangoDePreset(id, new Date()), pagina: 1 })

  return (
    <section className="filtros" aria-label="Filtros">
      <div className="filtros-fila">
        <div className="presets" role="group" aria-label="Rango de fechas">
          {PRESETS.map(p => (
            <button key={p.id} type="button" className={`preset${filtros.preset === p.id ? ' activo' : ''}`} aria-pressed={filtros.preset === p.id} onClick={() => aplicarPreset(p.id)}>{p.texto}</button>
          ))}
          <button type="button" className={`preset${filtros.preset === 'personalizado' ? ' activo' : ''}`} aria-pressed={filtros.preset === 'personalizado'} onClick={() => alCambiar({ preset: 'personalizado', pagina: 1 })}>Personalizado</button>
        </div>
        <label className="filtro-buscar">
          <span className="solo-lectores">Buscar</span>
          <input type="search" placeholder="Buscar por cliente, identidad o N.º de cotización" value={texto} maxLength={100} onChange={e => setTexto(e.target.value)} />
        </label>
      </div>

      <div className="filtros-fila">
        {filtros.preset === 'personalizado' && (
          <>
            <label className="filtro">Desde
              <input type="date" value={filtros.desde} max={filtros.hasta} onChange={e => e.target.value && alCambiar({ desde: e.target.value, pagina: 1 })} />
            </label>
            <label className="filtro">Hasta
              <input type="date" value={filtros.hasta} min={filtros.desde} onChange={e => e.target.value && alCambiar({ hasta: e.target.value, pagina: 1 })} />
            </label>
          </>
        )}
        <label className="filtro">Plan
          <select value={filtros.plan} onChange={e => alCambiar({ plan: e.target.value, pagina: 1 })}>
            <option value="">Todos</option>
            {opciones?.planes.map(p => <option key={`${p.codProd}|${p.codPlan}`} value={`${p.codProd}|${p.codPlan}`}>{p.plan || `${p.codProd}-${p.codPlan}`}</option>)}
          </select>
        </label>
        <label className="filtro">Punto de servicio
          <select value={filtros.puntoServicio} onChange={e => alCambiar({ puntoServicio: e.target.value, pagina: 1 })}>
            <option value="">Todos</option>
            {opciones?.puntosServicio.map(p => <option key={p.codigo} value={p.codigo}>{p.descripcion || p.codigo}</option>)}
          </select>
        </label>
        {hayFiltros && <Boton variante="texto" onClick={alLimpiar}>Limpiar filtros</Boton>}
      </div>
    </section>
  )
}
