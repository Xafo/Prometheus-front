import { useEffect, useMemo, useState } from 'react'
import { AvisoError, Alerta, Esqueleto, Icono } from '../../../../compartido/ui'
import { listarCotizaciones } from '../bandeja/api'
import { filtrosPorDefecto } from '../bandeja/filtros'
import type { Cotizacion } from '../bandeja/tipos'
import { obtenerAreas, obtenerPlanes, planVigente } from './api'
import { nombreArea, presentacionArea } from './areas'
import { leerError, type ErrorMostrable } from './errores'
import type { Opcion, PlanCotizable } from './tipos'

export function PasoProducto({ alElegir, alRetomar }: { alElegir: (plan: PlanCotizable) => void; alRetomar?: (idepol: number) => void }) {
  const [enCurso, setEnCurso] = useState<Cotizacion[]>([])
  const [areas, setAreas] = useState<Opcion[] | null>(null)
  const [area, setArea] = useState<string | null>(null)
  const [planes, setPlanes] = useState<PlanCotizable[] | null>(null)
  const [filtro, setFiltro] = useState('')
  const [error, setError] = useState<ErrorMostrable>('')
  const [verificando, setVerificando] = useState('')

  useEffect(() => {
    // Cotizaciones sin prima calculada de los últimos 30 días: se pueden retomar.
    listarCotizaciones({ ...filtrosPorDefecto(new Date()), tamano: 25 })
      .then(p => setEnCurso(p.elementos.filter(c => c.primaTotal === 0).slice(0, 3)))
      .catch(() => {})
    obtenerAreas().then(a => { setAreas(a); if (a.length === 1) elegirArea(a[0].codigo) }).catch(e => setError(leerError(e)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function elegirArea(codigo: string) {
    setArea(codigo); setPlanes(null); setFiltro(''); setError('')
    obtenerPlanes(codigo).then(setPlanes).catch(e => setError(leerError(e)))
  }

  const elegirPlan = async (p: PlanCotizable) => {
    setVerificando(p.clave); setError('')
    try {
      const v = await planVigente(p.clave)
      if (!v.existe) setError('El plan ya no está disponible.')
      else if (!v.vigente) setError('El plan está vencido y no se puede cotizar.')
      else alElegir(p)
    } catch (e) {
      setError(leerError(e))
    } finally {
      setVerificando('')
    }
  }

  const visibles = useMemo(() => {
    const t = filtro.trim().toLowerCase()
    return (planes ?? []).filter(p => !t || p.descripcion.toLowerCase().includes(t) || p.producto.toLowerCase().includes(t))
  }, [planes, filtro])

  return (
    <section aria-labelledby="t-producto">
      <h2 id="t-producto" className="solo-lectores">Producto</h2>
      {alRetomar && enCurso.length > 0 && (
        <div className="en-curso">
          <h3 className="subtitulo">Continúa donde quedaste</h3>
          <ul>
            {enCurso.map(c => (
              <li key={c.idepol}>
                <div><strong>{c.cliente}</strong><span className="texto-suave sub">{c.plan} · N.º {c.idepol}</span></div>
                <button type="button" className="boton boton-secundario" aria-label={`Continuar la cotización ${c.idepol}`} onClick={() => alRetomar(c.idepol)}>Continuar</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <h3 className="subtitulo">Área</h3>
      <AvisoError error={error} />
      {!areas && !error && <Esqueleto alto={80} />}
      <div className="areas" role="group" aria-label="Áreas">
        {areas?.map(a => {
          const { icono, detalle } = presentacionArea(a.descripcion)
          const elegida = area === a.codigo
          return (
            <button key={a.codigo} type="button" className={`area${elegida ? ' elegida' : ''}`} aria-pressed={elegida} onClick={() => elegirArea(a.codigo)}>
              <span className="area-icono"><Icono nombre={icono} tamano={24} /></span>
              <span className="area-texto">
                <strong>{nombreArea(a.descripcion)}</strong>
                <span className="area-detalle">{detalle}</span>
              </span>
              <span className="area-marca" aria-hidden="true">✓</span>
            </button>
          )
        })}
      </div>
      {area && (
        <>
          <h3 className="subtitulo">Planes disponibles</h3>
          {!planes && <Esqueleto alto={120} />}
          {planes && planes.length === 0 && <Alerta tipo="info">No tienes planes habilitados en esta área.</Alerta>}
          {planes && planes.length > 0 && (
            <>
              <div className="buscar-plan" style={{ marginBottom: 12 }}>
                <input type="search" placeholder="Buscar plan…" aria-label="Buscar plan" value={filtro} onChange={e => setFiltro(e.target.value)} />
              </div>
              <ul className="tarjetas-plan">
                {visibles.map(p => (
                  <li key={p.clave}>
                    <button type="button" className="tarjeta-plan" disabled={!!verificando} aria-busy={verificando === p.clave} onClick={() => elegirPlan(p)}>
                      <span className="plan-codigo">{p.producto}</span>
                      <strong>{p.descripcion}</strong>
                      <span className="texto-suave sub">Plan {p.plan}{p.moneda && p.moneda !== 'T' ? ` · ${p.moneda === 'L' ? 'Lempiras' : 'Dólares'}` : ''}</span>
                      <span className="plan-accion">{verificando === p.clave ? 'Verificando…' : 'Cotizar →'}</span>
                    </button>
                  </li>
                ))}
                {visibles.length === 0 && <li className="texto-suave">Ningún plan coincide con “{filtro}”.</li>}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  )
}
