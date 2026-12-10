import { AvisoError, Boton, Esqueleto } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { emisor, type Poliza } from './api'
import { useConsulta } from './controles'
import type { Ejecutar } from './Emisor'

type Mejora = { gestion: number; fecha: string; cliente: string; etapa: number }

export function BandejaMejoras({ ejecutar, ocupado, continuar, volver }: {
  ejecutar: Ejecutar; ocupado: boolean; continuar: (poliza: Poliza) => void; volver: () => void
}) {
  const consulta = useConsulta<Mejora[]>('/mejoras')
  return <section>
    <h2>Mejoras pendientes</h2>
    {consulta?.error != null && <AvisoError error={leerError(consulta.error)} />}
    {!consulta && <Esqueleto alto={100} />}
    {consulta?.datos?.length === 0 && <p>No hay gestiones de mejora pendientes.</p>}
    {!!consulta?.datos?.length && <ul>
      {consulta.datos.map(m => <li key={m.gestion}>
        <strong>Gestión {m.gestion}</strong> · {m.cliente} · {m.fecha}
        <Boton variante="texto" disabled={ocupado} onClick={() => void ejecutar(async () => {
          continuar(await emisor<Poliza>('/mejoras/' + m.gestion + '/retomar', { metodo: 'POST' }))
        })}>Retomar gestión {m.gestion}</Boton>
      </li>)}
    </ul>}
    <Boton variante="secundario" disabled={ocupado} onClick={volver}>Volver al Emisor</Boton>
  </section>
}
