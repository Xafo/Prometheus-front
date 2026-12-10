import { useMemo, useRef } from 'react'
import { Boton } from '../../../compartido/ui'
import { DatosParticulares, type FuenteDatosParticulares, type ManejadorDatos } from '../cotizaciones/cotizador/DatosParticulares'
import { emisor, type Poliza } from './api'
import type { Ejecutar } from './Emisor'

const ruta = '/polizas/datos-particulares'
export function PasoDatosParticulares({ poliza, ejecutar, ocupado, continuar, revisarError }: {
  poliza: Poliza; ejecutar: Ejecutar; ocupado: boolean; continuar: () => void; revisarError: (error: unknown) => void
}) {
  const formulario = useRef<ManejadorDatos>(null)
  const { expediente } = poliza
  const fuente = useMemo<FuenteDatosParticulares>(() => {
    async function conExpediente<T>(solicitud: Promise<T>) {
      try { return await solicitud } catch (error) { revisarError(error); throw error }
    }
    return {
      obtener: () => conExpediente(emisor(ruta, { expediente })),
      guardar: valores => conExpediente(emisor(ruta, { expediente, metodo: 'PUT', cuerpo: { valores } })),
      listas: (campos, valores) => conExpediente(emisor(ruta + '/listas', { expediente, cuerpo: { campos, valores } })),
    }
  }, [expediente, revisarError])
  return <section>
    <h2>Datos particulares</h2>
    <DatosParticulares ref={formulario} fuente={fuente} certificado={poliza.certificado} existente alGuardar={() => {}} />
    <div className="acciones-paso">
      <Boton cargando={ocupado} onClick={() => void ejecutar(async () => {
        if (await formulario.current?.guardar()) continuar()
      })}>Siguiente</Boton>
    </div>
  </section>
}
