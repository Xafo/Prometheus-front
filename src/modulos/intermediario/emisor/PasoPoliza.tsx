import { useState } from 'react'
import { AvisoError, Campo, Selector } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { emisor, type Cobro, type Opcion, type Plan, type Poliza } from './api'
import { Formulario, Lista, useConsulta } from './controles'
import { fechaHonduras } from './validaciones'
import type { Ejecutar } from './Emisor'

export function PasoPoliza({ ficha, ocupado, ejecutar, continuar, revisarError }: {
  ficha: string; ocupado: boolean; ejecutar: Ejecutar; revisarError: (error: unknown) => void; continuar: (poliza: Poliza) => void
}) {
  const [id, cambiarPlan] = useState('')
  const planes = useConsulta<Plan[]>('/planes')
  const oficinas = useConsulta<Opcion[]>('/catalogos/oficinas')
  const cobro = useConsulta<Cobro[]>('/clientes/direcciones-cobro', { ficha }, revisarError)
  const plan = planes?.datos?.find(p => String(p.idEmiWeb) === id)
  const monedas = useConsulta<Opcion[]>(plan ? '/catalogos/monedas?' + new URLSearchParams({ producto: plan.producto }) : null)
  const error = planes?.error ?? oficinas?.error ?? cobro?.error ?? monedas?.error
  return <>
    {error != null && <AvisoError error={leerError(error)} />}
    {cobro?.datos?.length === 0 && <AvisoError error="El cliente debe tener una dirección de cobro para emitir." />}
    <Formulario titulo="Póliza" texto="Crear póliza" ocupado={ocupado} guardar={datos => {
      void ejecutar(async () => continuar(await emisor<Poliza>('/polizas', { ficha, cuerpo: {
        ...Object.fromEntries(datos), idEmiWeb: Number(id), direccionCobro: Number(datos.get('direccionCobro')),
      } })))
    }}>
      <Selector etiqueta="Producto y plan" valor={id} alCambiar={cambiarPlan} required
        opciones={planes?.datos?.map(p => ({ codigo: String(p.idEmiWeb), descripcion: p.descProducto + ' · ' + p.descPlan })) ?? []} />
      <Lista nombre="oficinaEmision" etiqueta="Oficina de emisión" opciones={oficinas?.datos ?? []} />
      <Lista nombre="oficinaSuscripcion" etiqueta="Oficina de suscripción" opciones={oficinas?.datos ?? []} />
      <Lista key={id} nombre="moneda" etiqueta="Moneda" opciones={monedas?.datos ?? []} />
      <Campo etiqueta="Inicio de vigencia" name="inicioVigencia" type="date" defaultValue={fechaHonduras()} min={fechaHonduras(-5)} required />
      <Lista nombre="direccionCobro" etiqueta="Dirección de cobro" opciones={cobro?.datos?.map(d => ({ codigo: String(d.numero), descripcion: d.direccion })) ?? []} />
    </Formulario>
  </>
}
