import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import { AvisoError, Boton } from '../../../compartido/ui'
import { obtenerGestion } from './api'
import { BuscadorStatus } from './BuscadorStatus'
import { RecorridoGestion } from './RecorridoGestion'
import { TarjetaGestion } from './TarjetaGestion'
import type { DetalleGestion } from './tipos'
import './gestiones.css'

/**
 * Mi Status: buscador por N.º de gestión o de solicitud con la etapa del BPM. No hay lista de «mis gestiones»:
 * el intermediario no figura en el BPM, así que solo se consulta por número (como el legado).
 */
export default function MiStatus() {
  const [parametros, setParametros] = useSearchParams()
  const pedida = Number(parametros.get('gestion')) || null
  const [detalle, setDetalle] = useState<DetalleGestion | null>(null)
  const [error, setError] = useState<ErrorMostrable>('')

  // Desde el inicio («Ver recorrido») llega ?gestion=N: se muestra con su recorrido abierto.
  const cargar = () => {
    setDetalle(null); setError('')
    if (!pedida) return
    obtenerGestion(pedida).then(setDetalle).catch(e => setError(leerError(e, 'No encontramos una gestión con ese número.')))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(cargar, [pedida])

  const cerrar = () => setParametros({}, { replace: true })

  return (
    <>
      <h1>Mi Status</h1>
      <p className="texto-suave">Revisa en qué etapa del proceso va una gestión con su número de gestión o de solicitud.</p>

      <BuscadorStatus />

      <AvisoError error={error} alReintentar={pedida ? cargar : undefined} />
      {detalle && (
        <section className="mi-status-seccion" aria-label={`Gestión ${detalle.gestion.gestion}`}>
          <TarjetaGestion g={detalle.gestion} historial={detalle.historial} accion={<Boton variante="texto" onClick={cerrar}>Cerrar</Boton>} />
          <RecorridoGestion gestion={detalle.gestion.gestion} historial={detalle.historial} />
        </section>
      )}
    </>
  )
}
