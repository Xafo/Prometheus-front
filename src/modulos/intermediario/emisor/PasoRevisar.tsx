import { useState } from 'react'
import { Boton, Campo } from '../../../compartido/ui'
import { emisor, type Beneficiario, type Cliente, type Emision, type Poliza, type Tarifa } from './api'
import { Formulario } from './controles'
import type { Ejecutar } from './Emisor'

export function ResumenPrima({ tarifa, forma }: { tarifa: Tarifa; forma: string }) {
  const prima = tarifa.prima
  return <dl>
    <dt>Forma de pago</dt><dd>{forma}</dd>
    <dt>Prima total</dt><dd>{prima?.calculada ? prima.moneda + ' ' + prima.total.toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'Prima no disponible'}</dd>
  </dl>
}

export function PasoRevisar({ cliente, poliza, tarifa, forma, beneficiario, ejecutar, ocupado, continuar, alPedirMejora }: {
  cliente?: Cliente; poliza: Poliza; tarifa: Tarifa; forma: string; beneficiario: Beneficiario | null
  ejecutar: Ejecutar; ocupado: boolean; continuar: (emision: Emision) => void; alPedirMejora: (gestion: number) => void
}) {
  const [solicitar, cambiarSolicitud] = useState(false)
  return <section>
    <h2>Revisar y emitir</h2>
    <dl>
      {cliente && <><dt>Cliente</dt><dd>{cliente.nombre}</dd></>}
      {poliza.gestion && <><dt>Gestión</dt><dd>{poliza.gestion}</dd></>}
      <dt>Póliza</dt><dd>{poliza.numero} · {poliza.producto} · {poliza.plan}</dd>
      {!poliza.colectiva && <><dt>Beneficiario financiero</dt><dd>{beneficiario?.descripcion ?? 'Sin beneficiario'}</dd></>}
    </dl>
    <ResumenPrima tarifa={tarifa} forma={forma} />
    {!poliza.gestion && !poliza.colectiva &&
      <Boton variante="texto" disabled={ocupado} onClick={() => cambiarSolicitud(!solicitar)}>{solicitar ? 'Cancelar solicitud' : 'Pedir mejora'}</Boton>}
    {solicitar && <Formulario titulo="Solicitar mejora" texto="Enviar solicitud" ocupado={ocupado} guardar={datos => {
      void ejecutar(async () => {
        const respuesta = await emisor<{ gestion: number }>('/polizas/mejoras', {
          expediente: poliza.expediente, cuerpo: { observacion: datos.get('observacion') },
        })
        alPedirMejora(respuesta.gestion)
      })
    }}><Campo etiqueta="Observación" name="observacion" maxLength={1000} required /></Formulario>}
    {!solicitar && <Boton cargando={ocupado} onClick={() => void ejecutar(async () => continuar(await emisor<Emision>('/polizas/emitir', {
      expediente: poliza.expediente, cuerpo: { formaPago: tarifa.formaPago },
    })))}>Emitir póliza</Boton>}
  </section>
}
