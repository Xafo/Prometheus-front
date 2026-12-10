import { useEffect, useRef, useState } from 'react'
import { AvisoError, Boton, Campo, Esqueleto, Pasos, Tarjeta } from '../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../compartido/api/errores'
import { cotizar, obtenerFormulario, obtenerPlanes } from './api'
import { FormularioDinamico, validarCampo, validarTodo } from './FormularioDinamico'
import { Comparativo, LEYENDA, Recibo } from './Recibo'
import type { Contacto, Formulario, PlanPublico, ResultadoCotizacion, Valores } from './tipos'
import './cotizadorPublico.css'

const PASOS = ['Plan', 'Datos', 'Contacto', 'Resultado']
const [PLAN, DATOS, CONTACTO, RESULTADO] = [0, 1, 2, 3]
const sinContacto: Contacto = { nombre: '', correo: '', telefono: '' }

/**
 * Cotizador Público (D-23): da una cifra referencial con la tarifa vigente del plan.
 * No guarda nada ni crea una cotización en el cotizador normal. Lo usan la página pública /cotizar y el portal.
 */
export default function CotizadorPublico() {
  const [paso, setPaso] = useState(PLAN)
  /** Último paso al que se llegó por el flujo normal (el stepper solo deja volver hasta ahí). */
  const [alcanzado, setAlcanzado] = useState(PLAN)
  const [planes, setPlanes] = useState<PlanPublico[] | null>(null)
  const [formulario, setFormulario] = useState<Formulario | null>(null)
  const [valores, setValores] = useState<Valores>({})
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [contacto, setContacto] = useState<Contacto>(sinContacto)
  const [resultado, setResultado] = useState<ResultadoCotizacion | null>(null)
  const [elegida, setElegida] = useState('')
  const [error, setError] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)

  const cargarPlanes = () => {
    setError('')
    obtenerPlanes().then(setPlanes).catch(e => setError(leerError(e, 'No pudimos cargar los planes.')))
  }
  useEffect(cargarPlanes, [])

  const ir = (p: number, tope = Math.max(alcanzado, p)) => { setPaso(p); setAlcanzado(tope); setError(''); raiz.current?.scrollIntoView?.({ block: 'start' }) }

  const elegirPlan = async (plan: PlanPublico) => {
    setOcupado(true); setError('')
    try {
      const f = await obtenerFormulario(plan.codigo)
      // Al cambiar de plan se conservan los datos que coinciden (mismos códigos de campo).
      setValores(v => Object.fromEntries(f.campos.filter(c => v[c.codigo]).map(c => [c.codigo, v[c.codigo]])))
      setFormulario(f); setErrores({}); setResultado(null); ir(DATOS, DATOS)
    } catch (e) { setError(leerError(e, 'No pudimos abrir el formulario del plan.')) }
    finally { setOcupado(false) }
  }

  const enfocarPrimerError = (codigos: string[]) =>
    requestAnimationFrame(() => raiz.current?.querySelector<HTMLElement>(`[data-campo="${codigos[0]}"]`)?.focus())

  const continuarDatos = () => {
    if (!formulario) return
    const e = validarTodo(formulario.campos, valores)
    setErrores(e)
    if (Object.keys(e).length) { enfocarPrimerError(Object.keys(e)); return }
    ir(CONTACTO)
  }

  const calcular = async () => {
    if (!formulario) return
    setOcupado(true); setError('')
    try {
      const r = await cotizar(formulario.plan, valores)
      setResultado(r); setElegida(r.oferta.plan); ir(RESULTADO)
    } catch (e) {
      const legible = leerError(e, 'No pudimos calcular la prima.')
      if (Object.keys(legible.campos).length) {
        // El servidor encontró datos por corregir: se vuelve al formulario con cada campo marcado.
        setErrores(legible.campos); ir(DATOS); enfocarPrimerError(Object.keys(legible.campos))
      }
      setError(legible)
    } finally { setOcupado(false) }
  }

  const otroVehiculo = () => { setValores({}); setErrores({}); setResultado(null); ir(DATOS, DATOS) }
  const nueva = () => { setValores({}); setErrores({}); setResultado(null); setContacto(sinContacto); setFormulario(null); ir(PLAN, PLAN) }

  const oferta = resultado && ([resultado.oferta, ...resultado.alternativas].find(o => o.plan === elegida) ?? resultado.oferta)

  return (
    <div className="cotizador-publico" ref={raiz}>
      <Pasos pasos={PASOS} actual={paso} alcanzado={alcanzado} alElegir={i => ir(i)} />
      <AvisoError error={error} alReintentar={paso === PLAN && !planes ? cargarPlanes : undefined} />

      {paso === PLAN && (
        <section aria-labelledby="t-plan">
          <h2 id="t-plan">¿Qué quieres cotizar?</h2>
          {!planes ? <Esqueleto alto={120} /> : planes.length === 0
            ? <Tarjeta><p>Por ahora no hay planes disponibles para cotizar.</p></Tarjeta>
            : (
              <div className="planes-cp">
                {planes.map(p => (
                  <button key={p.codigo} type="button" className="plan-cp" disabled={ocupado} onClick={() => void elegirPlan(p)}>
                    {p.agrupador && <span className="ceja">{p.agrupador}</span>}
                    <strong>{p.nombre}</strong>
                    {p.descripcion && <span className="texto-suave">{p.descripcion}</span>}
                    <span className="plan-cp-accion">Cotizar →</span>
                  </button>
                ))}
              </div>
            )}
        </section>
      )}

      {paso === DATOS && formulario && (
        <section aria-labelledby="t-datos">
          <h2 id="t-datos">Datos para cotizar {formulario.planNombre}</h2>
          <p className="texto-suave">Con estos datos calculamos la prima. Nada de esto se guarda.</p>
          <FormularioDinamico campos={formulario.campos} valores={valores} errores={errores}
            alCambiar={(c, v) => {
              setValores(x => ({ ...x, [c]: v }))
              if (errores[c]) setErrores(x => ({ ...x, [c]: '' }))
              // Cambió un dato: el resultado anterior ya no vale.
              if (resultado) { setResultado(null); setAlcanzado(a => Math.min(a, CONTACTO)) }
            }}
            alSalir={c => { const campo = formulario.campos.find(x => x.codigo === c); if (campo && valores[c]) setErrores(x => ({ ...x, [c]: validarCampo(campo, valores[c]) })) }} />
          <div className="acciones-paso">
            <Boton variante="texto" onClick={() => ir(PLAN)}>← Cambiar plan</Boton>
            <Boton className="empuja" onClick={continuarDatos}>Siguiente</Boton>
          </div>
        </section>
      )}

      {paso === CONTACTO && formulario && (
        <section aria-labelledby="t-contacto">
          <h2 id="t-contacto">¿Para quién es? <span className="texto-suave">(opcional)</span></h2>
          <p className="texto-suave">Solo aparece en el recibo que imprimes o descargas; no se envía ni se guarda.</p>
          <div className="rejilla-cp">
            <Campo etiqueta="Nombre" value={contacto.nombre} maxLength={120} autoComplete="name" onChange={e => setContacto(c => ({ ...c, nombre: e.target.value }))} />
            <Campo etiqueta="Correo" type="email" value={contacto.correo} maxLength={120} autoComplete="email" onChange={e => setContacto(c => ({ ...c, correo: e.target.value }))} />
            <Campo etiqueta="Teléfono" type="tel" value={contacto.telefono} maxLength={30} autoComplete="tel" onChange={e => setContacto(c => ({ ...c, telefono: e.target.value }))} />
          </div>
          <div className="acciones-paso">
            <Boton variante="texto" onClick={() => ir(DATOS)}>← Atrás</Boton>
            <Boton className="empuja" cargando={ocupado} onClick={() => void calcular()}>Calcular prima</Boton>
          </div>
        </section>
      )}

      {paso === RESULTADO && resultado && oferta && (
        <section aria-labelledby="recibo-titulo" aria-live="polite">
          <div className="recibo-imprimir"><Recibo resultado={resultado} oferta={oferta} contacto={contacto} /></div>
          <Comparativo resultado={resultado} elegida={elegida} alElegir={setElegida} />
          <div className="acciones-paso no-imprimir">
            <Boton variante="texto" onClick={nueva}>＋ Nueva cotización</Boton>
            <Boton variante="secundario" onClick={otroVehiculo}>Cotizar con otros datos</Boton>
            <Boton className="empuja" onClick={() => window.print()} title="Elige «Guardar como PDF» en la ventana de impresión">Descargar PDF</Boton>
          </div>
        </section>
      )}
      {paso !== RESULTADO && <p className="texto-suave nota-cp no-imprimir">{LEYENDA}</p>}
    </div>
  )
}
