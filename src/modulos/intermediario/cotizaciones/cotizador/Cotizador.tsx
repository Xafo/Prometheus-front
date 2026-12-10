import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AvisoError, Boton, Esqueleto, Pasos, Tarjeta, useCambios, useCambiosSinGuardar } from '../../../../compartido/ui'
import { dinero } from '../../../../compartido/formato/dinero'
import { obtenerDetalle } from './api'
import { leerError, type ErrorMostrable } from './errores'
import { PasoCliente, clienteVacio, type DatosCliente } from './PasoCliente'
import { PasoCondiciones } from './PasoCondiciones'
import { PasoCotizacion, textoCuotas } from './PasoCotizacion'
import { PasoFinalizar } from './PasoFinalizar'
import { PasoProducto } from './PasoProducto'
import { PasoDatosParticulares } from './PasoDatosParticulares'
import type { DetalleCotizador, PlanCotizable, Prima } from './tipos'
import './cotizador.css'

const PASOS = ['Producto', 'Cliente', 'Condiciones', 'Datos particulares', 'Cotización', 'Listo']
/** Nombre de cada paso en la URL (?paso=): refrescar mantiene el paso y «Atrás» del navegador retrocede. */
const CLAVES = ['producto', 'cliente', 'condiciones', 'datos', 'cotizacion', 'listo']
const TITULOS = [
  'Elige el producto que quieres cotizar.',
  'Dinos para quién es la cotización.',
  'Define la moneda y dónde se atiende.',
  'Completa los datos particulares del bien asegurado. «Siguiente» los guarda.',
  'Elige cómo paga el cliente y calcula la prima.',
  'Todo listo: comparte la cotización con tu cliente.',
]
const [PRODUCTO, CLIENTE, CONDICIONES, RIESGO, COTIZACION, FINALIZAR] = [0, 1, 2, 3, 4, 5]
export const RUTA_BANDEJA = '/intermediario/cotizaciones/bandeja'

/**
 * Asistente de cotización (D-17): Producto → Cliente → Condiciones → Datos particulares → Cotización → Finalizar.
 * La URL manda: ?idepol= identifica la cotización y ?paso= el paso. Entrar sin idepol siempre empieza una nueva.
 */
export default function Cotizador() {
  const [params, setParams] = useSearchParams()
  const navegar = useNavigate()
  const { confirmar } = useCambios()
  const idepol = Number(params.get('idepol')) || null
  const pedido = CLAVES.indexOf(params.get('paso') ?? '')

  const [plan, setPlan] = useState<PlanCotizable | null>(null)
  const [cliente, setCliente] = useState<DatosCliente>(clienteVacio)
  const [detalle, setDetalle] = useState<DetalleCotizador | null>(null)
  const [prima, setPrima] = useState<Prima | null>(null)
  const [error, setError] = useState<ErrorMostrable>('')
  /** Los datos particulares cambiaron después de calcular: al volver a Cotización se recalcula con la misma forma. */
  const [desactualizada, setDesactualizada] = useState(false)
  const [alcanzado, setAlcanzado] = useState(idepol ? Math.max(RIESGO, pedido) : PRODUCTO)

  // Con cotización: de Riesgo en adelante. Sin ella: solo hasta donde hay datos (al refrescar se pierden plan y cliente).
  const paso = idepol
    ? Math.min(Math.max(pedido < 0 ? RIESGO : pedido, RIESGO), FINALIZAR)
    : pedido === CLIENTE && plan ? CLIENTE : pedido === CONDICIONES && plan ? CONDICIONES : PRODUCTO

  // Cambió la cotización de la URL (menú «Cotizador», «Nueva cotización», o se abrió otra): el asistente se reinicia.
  const anterior = useRef(idepol)
  useEffect(() => {
    if (anterior.current === idepol) return
    const deNingunaANueva = anterior.current === null
    anterior.current = idepol
    setDetalle(null); setPrima(null); setError(''); setDesactualizada(false)
    if (!idepol) { setPlan(null); setCliente(clienteVacio); setAlcanzado(PRODUCTO) }
    else { if (!deNingunaANueva) setPlan(null); setAlcanzado(RIESGO) }
  }, [idepol])

  const recargar = useCallback(async (id: number) => {
    try {
      const d = await obtenerDetalle(id)
      setDetalle(d); setPrima(p => p ?? (d.prima.calculada ? d.prima : null)); setError('')
      if (d.prima.calculada) setAlcanzado(a => Math.max(a, FINALIZAR))
      return d
    } catch (e) { setError(leerError(e, 'No pudimos abrir la cotización.')); return null }
  }, [])

  useEffect(() => { if (idepol) void recargar(idepol) }, [idepol, recargar])

  // Antes de crear la cotización, lo escrito vive solo en pantalla: salir pide confirmación.
  useCambiosSinGuardar('cotizador-borrador', !idepol && paso > PRODUCTO)

  const ir = (p: number, id: number | null = idepol) => {
    setParams(id ? { idepol: String(id), paso: CLAVES[p] } : { paso: CLAVES[p] })
    setAlcanzado(a => Math.max(a, p))
    window.scrollTo?.({ top: 0 })
  }
  const nueva = () => confirmar(() => setParams({}))
  const salir = () => confirmar(() => navegar(RUTA_BANDEJA))

  const conCotizacion = idepol && detalle
  return (
    <>
      <div className="cot-encabezado">
        <div>
          <h1>{idepol ? `Cotización ${idepol}` : 'Nueva cotización'}</h1>
          <p className="texto-suave">{TITULOS[paso]}</p>
        </div>
        <div className="cot-acciones">
          {idepol
            ? <>
                <Boton variante="texto" onClick={nueva}>＋ Nueva cotización</Boton>
                <Boton variante="secundario" onClick={salir} title="Lo que ya guardaste queda en la bandeja">Guardar y salir</Boton>
              </>
            : paso > PRODUCTO && <Boton variante="texto" onClick={salir}>Cancelar</Boton>}
        </div>
      </div>
      <Pasos pasos={PASOS} actual={paso} alcanzado={alcanzado} desde={idepol ? RIESGO : 0} alElegir={i => ir(i)}
        motivoFijado="La cotización ya está creada: para cambiar producto, cliente o condiciones, crea una nueva cotización." />
      {(plan || detalle) && paso !== PRODUCTO && (
        <dl className="contexto" aria-label="Resumen de la cotización">
          <div><dt>Plan</dt><dd>{plan?.descripcion ?? detalle?.cotizacion.plan}</dd></div>
          {(detalle?.cotizacion.cliente || cliente.nombre) && <div><dt>Cliente</dt><dd>{detalle?.cotizacion.cliente || cliente.nombre}</dd></div>}
          {(prima ?? detalle?.prima)?.calculada && (
            <div>
              <dt>Prima total{desactualizada ? ' (por recalcular)' : ''}</dt>
              <dd className="contexto-prima">{dinero((prima ?? detalle!.prima).total, detalle?.cotizacion.codMoneda === 'L' ? 'L' : 'US')}</dd>
              {(prima ?? detalle!.prima).formaPago && <dd className="contexto-cuotas">{textoCuotas(prima ?? detalle!.prima, detalle?.cotizacion.codMoneda === 'L' ? 'L' : 'US')}</dd>}
            </div>
          )}
        </dl>
      )}
      <Tarjeta className="cot-tarjeta">
        <AvisoError error={error} alReintentar={idepol ? () => void recargar(idepol) : undefined} />
        {paso === PRODUCTO && <PasoProducto alElegir={p => { setPlan(p); ir(CLIENTE) }} alRetomar={id => ir(RIESGO, id)} />}
        {paso === CLIENTE && <PasoCliente datos={cliente} alCambiar={setCliente} alContinuar={() => ir(CONDICIONES)} alAtras={() => ir(PRODUCTO)} />}
        {paso === CONDICIONES && plan && (
          <PasoCondiciones plan={plan} cliente={cliente} alAtras={() => ir(CLIENTE)} alCrear={id => { anterior.current = id; setAlcanzado(RIESGO); ir(RIESGO, id) }} />
        )}
        {paso >= RIESGO && !conCotizacion && !error && <Esqueleto alto={200} />}
        {paso === RIESGO && conCotizacion && <PasoDatosParticulares detalle={detalle} alCambiar={() => {
          // Cambió el riesgo: la prima ya no vale; «Listo» se vuelve a habilitar al recalcular.
          if ((prima ?? detalle.prima).calculada) { setDesactualizada(true); setAlcanzado(a => Math.min(a, COTIZACION)) }
          return recargar(idepol)
        }} alContinuar={() => ir(COTIZACION)} />}
        {paso === COTIZACION && conCotizacion && (
          <PasoCotizacion detalle={detalle} prima={prima ?? detalle.prima} desactualizada={desactualizada}
            alTarificar={p => { setPrima(p); setDesactualizada(false); setAlcanzado(FINALIZAR) }} alContinuar={() => ir(FINALIZAR)} alAtras={() => ir(RIESGO)} />
        )}
        {paso === FINALIZAR && conCotizacion && <PasoFinalizar planNombre={plan?.descripcion} detalle={detalle} prima={prima ?? detalle.prima} alNueva={nueva} alAtras={() => ir(COTIZACION)} />}
      </Tarjeta>
    </>
  )
}
