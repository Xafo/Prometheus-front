import { useEffect, useState } from 'react'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import { AvisoError, Boton, Esqueleto } from '../../../compartido/ui'
import { obtenerGestion } from './api'
import { fechaCorta, legible } from './formato'
import { agruparRecorrido, diasEntre, type BloqueRecorrido } from './resumen'
import type { MovimientoGestion } from './tipos'

const MAX_VISIBLES = 6
const PRIMEROS = 2
const ULTIMOS = 3

const dias = (n: number) => (n <= 0 ? 'menos de un día' : n === 1 ? '1 día' : `${n} días`)

function Bloque({ b }: { b: BloqueRecorrido }) {
  const n = diasEntre(b.inicio, b.fin)
  return (
    <li className={b.actual ? 'actual' : 'hecho'}>
      <span className="recorrido-punto" aria-hidden="true" />
      <div>
        <strong>{legible(b.etapa) || 'Sin nombre'}</strong>
        {b.actual && <span className="ceja recorrido-ceja">Aquí va</span>}
        {b.vuelta > 1 && <span className="recorrido-vuelta">{b.vuelta}.ª vez en esta área</span>}
        {b.actual && b.etapaDescripcion && <p>{b.etapaDescripcion}</p>}
        <span className="texto-suave recorrido-fechas">
          {b.inicio && (b.fin ? <>del {fechaCorta(b.inicio)} al {fechaCorta(b.fin)}</> : <>desde {fechaCorta(b.inicio)}</>)}
          {b.inicio && <> · {b.fin ? `tomó ${dias(n)}` : `lleva ${dias(n)}`}</>}
        </span>
      </div>
    </li>
  )
}

/**
 * Por dónde ha pasado la gestión (BPM_GESTION_DETALLE), sin repetir movimientos consecutivos en la misma área. Si ya se
 * tiene el recorrido se pasa en `historial` y no se vuelve a pedir.
 */
export function RecorridoGestion({ gestion, historial }: { gestion: number; historial?: MovimientoGestion[] }) {
  const [pasos, setPasos] = useState<MovimientoGestion[] | null>(historial ?? null)
  const [error, setError] = useState<ErrorMostrable>('')
  const [todo, setTodo] = useState(false)

  const cargar = () => {
    if (historial) { setPasos(historial); return }
    setError(''); setPasos(null)
    obtenerGestion(gestion).then(d => setPasos(d.historial)).catch(e => setError(leerError(e, 'No pudimos cargar el recorrido de la gestión.')))
  }
  useEffect(cargar, [gestion, historial]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <AvisoError error={error} alReintentar={cargar} />
  if (!pasos) return <Esqueleto alto={120} />
  const titulo = <h3 className="recorrido-titulo">Por dónde ha pasado</h3>
  if (pasos.length === 0) return <>{titulo}<p className="texto-suave">Esta gestión todavía no tiene movimientos registrados.</p></>

  const bloques = agruparRecorrido(pasos)
  const colapsar = !todo && bloques.length > MAX_VISIBLES
  const ocultos = bloques.length - PRIMEROS - ULTIMOS
  const fila = (b: BloqueRecorrido, i: number) => <Bloque key={i} b={b} />
  return (
    <>
      {titulo}
      <ol className="recorrido" aria-label={`Recorrido de la gestión ${gestion}`}>
        {colapsar ? (
          <>
            {bloques.slice(0, PRIMEROS).map(fila)}
            <li className="recorrido-mas">
              <span className="recorrido-punto" aria-hidden="true" />
              <Boton variante="texto" onClick={() => setTodo(true)}>Ver {ocultos} pasos más</Boton>
            </li>
            {bloques.slice(-ULTIMOS).map((b, i) => fila(b, bloques.length - ULTIMOS + i))}
          </>
        ) : bloques.map(fila)}
      </ol>
    </>
  )
}
