import { useEffect, useState } from 'react'
import { AvisoError, Boton, Esqueleto, Selector } from '../../../../compartido/ui'
import { GrupoOpciones } from './GrupoOpciones'
import { crearCotizacion, obtenerMonedas, obtenerPuntosServicio, obtenerSucursales } from './api'
import type { DatosCliente } from './PasoCliente'
import { leerError, type ErrorMostrable } from './errores'
import type { Opcion, PlanCotizable } from './tipos'

/** Moneda, sucursal y punto de servicio. Si solo hay una opción se elige sola. Al continuar se crea la cotización. */
export function PasoCondiciones({ plan, cliente, alCrear, alAtras }: { plan: PlanCotizable; cliente: DatosCliente; alCrear: (idepol: number) => void; alAtras: () => void }) {
  const fija = plan.moneda && plan.moneda !== 'T' ? plan.moneda : null
  const [monedas, setMonedas] = useState<Opcion[] | null>(null)
  const [sucursales, setSucursales] = useState<Opcion[] | null>(null)
  const [puntos, setPuntos] = useState<Opcion[] | null>(null)
  const [moneda, setMoneda] = useState(fija ?? '')
  const [sucursal, setSucursal] = useState('')
  const [punto, setPunto] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<ErrorMostrable>('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vivo = true
    Promise.all([fija ? Promise.resolve<Opcion[]>([]) : obtenerMonedas(plan.producto), obtenerSucursales(), obtenerPuntosServicio()])
      .then(([m, s, p]) => {
        if (!vivo) return
        setMonedas(m); setSucursales(s); setPuntos(p)
        if (!fija && m.length === 1) setMoneda(m[0].codigo)
        if (s.length === 1) setSucursal(s[0].codigo)
        if (p.length === 1) setPunto(p[0].codigo)
      })
      .catch(e => vivo && setError(leerError(e)))
    return () => { vivo = false }
  }, [plan, fija])

  const crear = async () => {
    const e: Record<string, string> = {}
    if (!moneda) e.moneda = 'Elige la moneda.'
    if (!sucursal) e.sucursal = 'Elige la sucursal.'
    if (!punto) e.puntoServicio = 'Elige el punto de servicio.'
    setErrores(e)
    if (Object.keys(e).length) return
    setEnviando(true); setError('')
    try {
      const r = await crearCotizacion({
        plan: plan.clave, moneda, sucursal, puntoServicio: punto, identidad: cliente.identidad || undefined, nombre: cliente.nombre,
        telefono: cliente.telefono, celular: cliente.celular, email: cliente.email, direccion: cliente.direccion,
      })
      alCrear(r.idepol)
    } catch (err) {
      const r = leerError(err, 'No pudimos crear la cotización. Intenta de nuevo.')
      setError(r); setErrores(r.campos)
    } finally { setEnviando(false) }
  }

  const cargando = !sucursales && !error
  return (
    <section aria-labelledby="t-cond">
      <h2 id="t-cond">Condiciones de la cotización</h2>
      <AvisoError error={error} />
      {cargando ? <Esqueleto alto={140} /> : sucursales && (
        <div className="rejilla">
          {fija
            ? <div className="campo"><label>Moneda</label><div className="valor-fijo">{fija === 'L' ? 'Lempiras' : fija === 'US' || fija === 'D' ? 'Dólares' : fija}</div></div>
            : (monedas?.length ?? 0) <= 3
              ? <GrupoOpciones etiqueta="Moneda" opciones={monedas ?? []} valor={moneda} alCambiar={setMoneda} error={errores.moneda} />
              : <Selector etiqueta="Moneda" opciones={monedas ?? []} valor={moneda} alCambiar={setMoneda} error={errores.moneda} />}
          <Selector etiqueta="Sucursal" opciones={sucursales} valor={sucursal} alCambiar={setSucursal} error={errores.sucursal} />
          <Selector etiqueta="Punto de servicio" opciones={puntos ?? []} valor={punto} alCambiar={setPunto} error={errores.puntoServicio} />
        </div>
      )}
      <div className="acciones-paso">
        <Boton variante="texto" onClick={alAtras}>← Atrás</Boton>
        <Boton className="empuja" cargando={enviando} disabled={cargando} onClick={crear}>Crear y continuar</Boton>
      </div>
    </section>
  )
}
