import { AvisoError } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { emisor, type FormaPago, type Tarifa } from './api'
import { Formulario, Lista, useConsulta } from './controles'
import type { Ejecutar } from './Emisor'

export function PasoFormaPago({ expediente, ejecutar, ocupado, continuar, revisarError }: {
  expediente: string; ejecutar: Ejecutar; revisarError: (error: unknown) => void; ocupado: boolean; continuar: (tarifa: Tarifa, nombre: string) => void
}) {
  const formas = useConsulta<FormaPago[]>('/polizas/formas-pago', { expediente }, revisarError)
  return <>
    {formas?.error != null && <AvisoError error={leerError(formas.error)} />}
    <Formulario titulo="Forma de pago" texto="Calcular prima" ocupado={ocupado} guardar={datos => {
      const forma = formas?.datos?.find(f => f.codigo === datos.get('formaPago'))
      if (forma) void ejecutar(async () => continuar(await emisor<Tarifa>('/polizas/tarificar', {
        expediente, cuerpo: { formaPago: forma.codigo },
      }), forma.nombre))
    }}>
      <Lista nombre="formaPago" etiqueta="Forma de pago" opciones={formas?.datos?.map(f => ({ codigo: f.codigo, descripcion: f.nombre })) ?? []} />
    </Formulario>
  </>
}
