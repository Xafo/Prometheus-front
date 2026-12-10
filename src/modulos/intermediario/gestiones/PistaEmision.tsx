import { legible } from './formato'
import { hitosEmision } from './resumen'
import type { MovimientoGestion } from './tipos'

/** Hitos de una emisión de póliza (proceso 2). Si la gestión está en una etapa lateral, se informa aparte. */
export function PistaEmision({ historial, codEtapa, terminada }: { historial: MovimientoGestion[]; codEtapa: number; terminada: boolean }) {
  const { hitos, lateral } = hitosEmision(historial, codEtapa, terminada)
  return (
    <div className="pista-emision">
      <ol className="pista-hitos" aria-label="Avance de la emisión">
        {hitos.map(h => (
          <li key={h.clave} className={h.estado} aria-current={h.estado === 'actual' ? 'step' : undefined}>
            <span className="pista-punto" aria-hidden="true" />
            <span className="pista-nombre">{h.nombre}</span>
            {h.estado === 'hecho' && <span className="sr-only"> (listo)</span>}
            {h.estado === 'pendiente' && <span className="sr-only"> (pendiente)</span>}
          </li>
        ))}
      </ol>
      {lateral && !terminada && (
        <p className="pista-lateral">Detenida en: <strong>{legible(lateral.etapa) || `etapa ${lateral.codEtapa}`}</strong></p>
      )}
    </div>
  )
}
