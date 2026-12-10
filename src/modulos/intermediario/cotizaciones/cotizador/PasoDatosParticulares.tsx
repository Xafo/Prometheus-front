import { useRef, useState } from 'react'
import { Alerta, Boton, useCambios, useToast } from '../../../../compartido/ui'
import { DatosParticulares, type ManejadorDatos } from './DatosParticulares'
import { RiesgoEquipos, RiesgoInventario } from './RiesgoInventarioEquipos'
import { RiesgoUbicaciones } from './RiesgoUbicaciones'
import type { DetalleCotizador } from './tipos'

type Pestana = 'datos' | 'ubicacion' | 'inventario' | 'equipos'

/**
 * Datos particulares de cada certificado (hasta el máximo del producto) y, si el producto lo pide, ubicación,
 * inventario y equipos. «Siguiente» guarda lo escrito antes de avanzar: no hace falta presionar Guardar primero.
 */
export function PasoDatosParticulares({ detalle, alCambiar, alContinuar }: { detalle: DetalleCotizador; alCambiar: () => Promise<unknown>; alContinuar: () => void }) {
  const toast = useToast()
  const { confirmar } = useCambios()
  const formulario = useRef<ManejadorDatos>(null)
  const { reglas, certificados, plan, cotizacion } = detalle
  const numeros = certificados.map(c => c.numero)
  const siguiente = (numeros.length ? Math.max(...numeros) : 0) + 1
  const [sel, setSel] = useState(numeros[0] ?? 1)
  const [pestana, setPestana] = useState<Pestana>('datos')
  const [avanzando, setAvanzando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const existente = numeros.includes(sel)
  const varios = reglas.maximoCertificados > 1 || reglas.permiteAgregarCertificados
  const puedeAgregar = reglas.permiteAgregarCertificados && numeros.length > 0 && numeros.length < reglas.maximoCertificados && !numeros.includes(siguiente) && sel !== siguiente
  const planClave = `${plan.producto}-${plan.plan}-${plan.revision}`

  const pestanas: [Pestana, string][] = [['datos', 'Datos particulares']]
  if (reglas.ubicacion) pestanas.push(['ubicacion', 'Ubicación'])
  if (reglas.inventario) pestanas.push(['inventario', 'Inventario'])
  if (reglas.equipo) pestanas.push(['equipos', 'Equipos'])

  /** Cambiar de certificado o de pestaña: si hay cambios, se pregunta (Guardar / Descartar / Seguir aquí). */
  const ir = (cert: number, p: Pestana) => confirmar(() => { setSel(cert); setPestana(p) })

  const guardar = async () => {
    setGuardando(true)
    try { if (await formulario.current?.guardar()) toast(`Certificado ${sel} guardado`, 'exito') } finally { setGuardando(false) }
  }

  const avanzar = async () => {
    setAvanzando(true)
    try {
      // En la pestaña de datos se guarda lo escrito; en las otras ya se guarda cada fila al agregarla.
      if (pestana === 'datos' && formulario.current && !(await formulario.current.guardar())) return
      alContinuar()
    } finally { setAvanzando(false) }
  }

  const sinCertificado = numeros.length === 0 && !(pestana === 'datos' && sel === 1)

  return (
    <section aria-labelledby="t-datos">
      <h2 id="t-datos">Datos particulares</h2>

      {varios && (
        <div className="certificados" role="tablist" aria-label="Certificados">
          {numeros.map(n => (
            <button key={n} role="tab" aria-selected={sel === n} className={`pestana${sel === n ? ' activa' : ''}`} onClick={() => sel !== n && ir(n, 'datos')}>Certificado {n}</button>
          ))}
          {!existente && <button role="tab" aria-selected className="pestana activa">Certificado {sel} (nuevo)</button>}
          {puedeAgregar && <Boton variante="texto" onClick={() => ir(siguiente, 'datos')}>+ Agregar certificado</Boton>}
        </div>
      )}

      {pestanas.length > 1 && (
        <div className="pestanas" role="tablist" aria-label="Secciones del certificado">
          {pestanas.map(([id, t]) => (
            <button key={id} role="tab" aria-selected={pestana === id} className={`pestana${pestana === id ? ' activa' : ''}`}
              disabled={id !== 'datos' && !existente} onClick={() => pestana !== id && ir(sel, id)}>{t}</button>
          ))}
        </div>
      )}
      {!existente && pestanas.length > 1 && <Alerta tipo="info">Guarda los datos particulares para habilitar ubicación, inventario y equipos.</Alerta>}

      <div className="panel-riesgo" role="tabpanel">
        {pestana === 'datos' && <DatosParticulares ref={formulario} idepol={cotizacion.idepol} certificado={sel} existente={existente}
          copiarDe={!existente && numeros.length > 0 ? numeros[numeros.length - 1] : undefined} alGuardar={alCambiar} />}
        {pestana === 'ubicacion' && existente && <RiesgoUbicaciones idepol={cotizacion.idepol} certificado={sel} />}
        {pestana === 'inventario' && existente && <RiesgoInventario idepol={cotizacion.idepol} certificado={sel} plan={planClave} />}
        {pestana === 'equipos' && existente && <RiesgoEquipos idepol={cotizacion.idepol} certificado={sel} />}
      </div>

      <div className="acciones-paso">
        {(varios || pestanas.length > 1) && pestana === 'datos' && (
          <Boton variante="secundario" cargando={guardando} disabled={avanzando} onClick={guardar}>Guardar</Boton>
        )}
        <Boton className="empuja" cargando={avanzando} disabled={guardando || sinCertificado} onClick={avanzar}>Siguiente: calcular la prima →</Boton>
      </div>
    </section>
  )
}
