import { AvisoError, Campo, Esqueleto } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { emisor, type Beneficiario, type Beneficiarios } from './api'
import { Formulario, Lista, useConsulta } from './controles'
import type { Ejecutar } from './Emisor'

export function PasoBeneficiario({ expediente, ejecutar, ocupado, continuar, revisarError }: {
  expediente: string; ejecutar: Ejecutar; revisarError: (error: unknown) => void; ocupado: boolean; continuar: (beneficiario: Beneficiario | null) => void
}) {
  const lista = useConsulta<Beneficiarios>('/polizas/beneficiario', { expediente }, revisarError)
  if (!lista?.datos) return lista?.error ? <AvisoError error={leerError(lista.error)} /> : <Esqueleto alto={128} />
  const { opciones, guardado } = lista.datos
  return <Formulario titulo="Beneficiario financiero" texto="Revisar emisión" ocupado={ocupado} guardar={datos => {
    const codigo = String(datos.get('codigo') ?? '')
    const monto = Number(datos.get('monto'))
    if (!codigo || (codigo === guardado?.codigo && monto === guardado.monto)) {
      continuar(guardado)
      return
    }
    void ejecutar(async () => continuar((await emisor<Beneficiarios>('/polizas/beneficiario', {
      metodo: 'PUT', expediente, cuerpo: { codigo, monto },
    })).guardado))
  }}>
    <Lista nombre="codigo" etiqueta="Acreedor" opciones={opciones} inicial={guardado?.codigo} obligatoria={!!guardado} />
    <Campo etiqueta="Monto" name="monto" type="number" defaultValue={guardado?.monto ?? 0} min={0} max={999999999.99} step="0.01" ayuda="Con 0 se usa la suma asegurada." />
  </Formulario>
}
