import { Alerta, Boton } from '../../../compartido/ui'
import type { Emision, Tarifa } from './api'
import { ResumenPrima } from './PasoRevisar'

export function PasoResultado({ resultado, tarifa, forma, reiniciar }: {
  resultado: Emision; tarifa: Tarifa; forma: string; reiniciar: () => void
}) {
  return <section>
    <h2>Resultado</h2>
    <Alerta tipo="exito">Póliza emitida.</Alerta>
    {resultado.mensaje && <Alerta tipo="advertencia">{resultado.mensaje}</Alerta>}
    {resultado.gestionCerrada === false && <Alerta tipo="advertencia">La póliza se emitió. La gestión de mejora quedó pendiente de cierre.</Alerta>}
    <dl>
      <dt>Número de póliza</dt><dd>{resultado.numero}</dd>
      <dt>Certificado</dt><dd>{resultado.certificado}</dd>
      {resultado.operacion != null && <><dt>Operación</dt><dd>{resultado.operacion}</dd></>}
    </dl>
    <ResumenPrima tarifa={tarifa} forma={forma} />
    <Boton onClick={reiniciar}>Nueva emisión</Boton>
  </section>
}
