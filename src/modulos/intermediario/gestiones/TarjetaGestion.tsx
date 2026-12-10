import type { ReactNode } from 'react'
import { Insignia } from '../../../compartido/ui'
import { fechaHora, legible, tonoEstado } from './formato'
import { PistaEmision } from './PistaEmision'
import { diasEntre, faseGestion, PROCESO_EMISION, type FaseGestion } from './resumen'
import type { EstadoGestion, MovimientoGestion } from './tipos'

const FASES: { clave: FaseGestion; nombre: string }[] = [
  { clave: 'recibida', nombre: 'Recibida' },
  { clave: 'en-tramite', nombre: 'En trámite' },
  { clave: 'finalizada', nombre: 'Finalizada' },
]

/** «hace 3 días», «hace 1 día» o «hoy». */
export function haceDias(n: number): string {
  return n <= 0 ? 'hoy' : n === 1 ? 'hace 1 día' : `hace ${n} días`
}

/**
 * Dónde va una gestión: tres fases (no el % del BPM, que no significa nada), el área actual y cuánto lleva ahí.
 * Con el recorrido (`historial`) y siendo una emisión, muestra además los hitos de la póliza.
 */
export function TarjetaGestion({ g, historial, accion }: { g: EstadoGestion; historial?: MovimientoGestion[]; accion?: ReactNode }) {
  const fase = faseGestion(g, historial)
  const detenida = fase === 'detenida'
  const indice = fase === 'recibida' ? 0 : fase === 'en-tramite' ? 1 : 2
  const terminada = fase === 'finalizada' || detenida
  return (
    <article className="gestion" aria-label={`Gestión ${g.gestion}`}>
      <header className="gestion-cabecera">
        <div>
          <strong className="gestion-numero">Gestión {g.gestion}</strong>
          {g.solicitud > 0 && <span className="texto-suave"> · Solicitud {g.solicitud}</span>}
          <div className="texto-suave gestion-proceso">{[legible(g.proceso), legible(g.tipoGestion)].filter(Boolean).join(' · ')}</div>
        </div>
        <Insignia tono={tonoEstado(g.estado)}>{legible(g.estado)}</Insignia>
      </header>

      <ol className="gestion-fases" aria-label="Fase de la gestión">
        {FASES.map((f, i) => {
          const esUltima = i === 2
          const nombre = esUltima && detenida ? 'Detenida' : f.nombre
          const clase = i === indice ? `actual${detenida && esUltima ? ' detenida' : ''}` : i < indice ? 'hecha' : ''
          return (
            <li key={f.clave} className={clase} aria-current={i === indice ? 'step' : undefined}>
              <span className="fase-punto" aria-hidden="true" />
              <span>{nombre}</span>
            </li>
          )
        })}
      </ol>

      <div className="gestion-etapa">
        <span className="ceja">{terminada ? 'Última área' : 'Área actual'}</span>
        <h3>{legible(g.etapa) || 'Sin área asignada'}</h3>
        <span className="texto-suave gestion-tiempo">
          {g.fechaFin
            ? <>Terminó el {fechaHora(g.fechaFin)}</>
            : g.fechaAsignacion && <>En esta área desde {haceDias(diasEntre(g.fechaAsignacion))}</>}
        </span>
        {g.etapaDescripcion && <p>{g.etapaDescripcion}</p>}
      </div>

      {historial && g.codProceso === PROCESO_EMISION && <PistaEmision historial={historial} codEtapa={g.codEtapa} terminada={fase === 'finalizada'} />}

      <footer className="gestion-pie">
        <span className="texto-suave">{g.fechaRegistro && <>Ingresó el {fechaHora(g.fechaRegistro)}</>}</span>
        {accion}
      </footer>
    </article>
  )
}
