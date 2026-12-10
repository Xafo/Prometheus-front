import { useEffect, useRef, useState } from 'react'
import { AvisoError, Boton, Esqueleto } from '../../../../compartido/ui'
import { dinero } from '../../../../compartido/formato/dinero'
import { obtenerCoberturas, obtenerFormasPago, tarificar } from './api'
import { leerError, type ErrorMostrable } from './errores'
import type { Cobertura, DetalleCotizador, FormaPago, Prima } from './tipos'

/**
 * ¿Es la misma forma de pago? El código es PLAN-MODALIDAD; según la columna, Oracle puede devolver la modalidad
 * como número («1») o como texto («01»), así que se compara por valor.
 */
export function mismaForma(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const [pa, ma = ''] = a.split('-'); const [pb, mb = ''] = b.split('-')
  const igual = (x: string, y: string) => x === y || (/^\d+$/.test(x) && /^\d+$/.test(y) && Number(x) === Number(y))
  return igual(pa, pb) && igual(ma, mb)
}

/** Forma que se calcula sola al entrar: la de un solo pago (Contado) o la única disponible. */
export function formaInicial(formas: FormaPago[]): FormaPago | null {
  return formas.find(f => f.giros === 1) ?? (formas.length === 1 ? formas[0] : null)
}

/** «Primer pago L X · luego N pagos de L Y», con los montos reales que calculó TARIFICA. */
export function textoCuotas(p: Prima, m: 'L' | 'US'): string {
  const resto = p.cuotasRestantes ?? 0
  if (!resto || !p.montoCuota) return 'Pago único'
  return `Primer pago ${dinero(p.primeraCuota ?? 0, m)} · luego ${resto} ${resto === 1 ? 'pago' : 'pagos'} de ${dinero(p.montoCuota, m)}`
}

/**
 * Coberturas de la cotización. Con un solo certificado es una tabla; con varios, una pestaña por certificado
 * (pedido de QA: la lista seguida de todos los certificados no se distinguía).
 */
export function TablaCoberturas({ coberturas, moneda }: { coberturas: Cobertura[]; moneda: 'L' | 'US' }) {
  const certificados = [...new Set(coberturas.map(c => c.certificado))].sort((a, b) => a - b)
  const [elegido, setElegido] = useState(certificados[0])
  const actual = certificados.includes(elegido) ? elegido : certificados[0]
  const varios = certificados.length > 1
  const filas = varios ? coberturas.filter(c => c.certificado === actual) : coberturas
  const deducible = (c: Cobertura) =>
    c.porcDeducible ? (c.porcDeducible.includes('%') ? c.porcDeducible : `${c.porcDeducible}%`) : c.deducible ? dinero(c.deducible, moneda) : '—'
  const total = filas.reduce((s, c) => s + (c.prima ?? 0), 0)

  return (
    <>
      <h3 className="subtitulo">Coberturas</h3>
      {varios && (
        <div className="pestanas" role="tablist" aria-label="Coberturas por certificado">
          {certificados.map(n => (
            <button key={n} type="button" role="tab" id={`cob-tab-${n}`} aria-selected={n === actual} aria-controls="cob-panel"
              className={`pestana${n === actual ? ' activa' : ''}`} onClick={() => setElegido(n)}>Certificado {n}</button>
          ))}
        </div>
      )}
      <div className="tabla-simple-envoltura" id="cob-panel" role={varios ? 'tabpanel' : undefined} aria-labelledby={varios ? `cob-tab-${actual}` : undefined}>
        <table className="tabla-simple">
          <caption className="solo-lectores">{varios ? `Coberturas del certificado ${actual}` : 'Coberturas'}</caption>
          <thead><tr><th>Cobertura</th><th className="num">Suma asegurada</th><th className="num">Prima</th><th>Deducible</th></tr></thead>
          <tbody>
            {filas.map((c, i) => (
              <tr key={`${c.certificado}-${c.codigo}-${i}`}>
                <td>{c.descripcion}</td>
                <td className="num">{dinero(c.sumaAsegurada, moneda)}</td><td className="num">{dinero(c.prima, moneda)}</td>
                <td>{deducible(c)}</td>
              </tr>
            ))}
          </tbody>
          {varios && <tfoot><tr><th scope="row">Prima del certificado {actual}</th><td /><td className="num">{dinero(total, moneda)}</td><td /></tr></tfoot>}
        </table>
      </div>
    </>
  )
}

export function ResumenPrima({ prima }: { prima: Prima }) {
  const m = prima.moneda === 'L' ? 'L' : 'US'
  return (
    <dl className="resumen-prima" aria-label="Resumen de la prima">
      <div><dt>Prima neta</dt><dd>{dinero(prima.neta, m)}</dd></div>
      <div><dt>Gastos de emisión</dt><dd>{dinero(prima.gastos, m)}</dd></div>
      <div><dt>Recargos</dt><dd>{dinero(prima.recargos, m)}</dd></div>
      <div><dt>Impuesto</dt><dd>{dinero(prima.impuesto, m)}</dd></div>
      <div className="total">
        <dt>Prima total</dt><dd>{dinero(prima.total, m)}</dd>
        {prima.formaPago && <dd className="por-pago">{textoCuotas(prima, m)}</dd>}
      </div>
    </dl>
  )
}

type Props = {
  detalle: DetalleCotizador
  /** Prima más reciente (la de la última tarifa de esta visita o la grabada). */
  prima: Prima
  /** Los datos particulares cambiaron después de calcular: se vuelve a calcular con la misma forma. */
  desactualizada: boolean
  alTarificar: (p: Prima) => void
  alContinuar: () => void
  alAtras: () => void
}

/**
 * Forma de pago y prima. TARIFICA es obligatoria al elegir: graba la forma, genera el financiamiento y deja
 * las cuotas reales que luego usan el PDF y la bandeja (D-19). Al entrar se calcula sola con Contado.
 */
export function PasoCotizacion({ detalle, prima: primaInicial, desactualizada, alTarificar, alContinuar, alAtras }: Props) {
  const idepol = detalle.cotizacion.idepol
  const m = detalle.cotizacion.codMoneda === 'L' ? 'L' : 'US'
  const [formas, setFormas] = useState<FormaPago[] | null>(null)
  const [forma, setForma] = useState('')
  const [prima, setPrima] = useState<Prima>(primaInicial)
  const [vigente, setVigente] = useState(primaInicial.calculada && !desactualizada)
  /** Primas exactas calculadas en esta visita, por forma de pago. */
  const [exactas, setExactas] = useState<Record<string, Prima>>({})
  const [coberturas, setCoberturas] = useState<Cobertura[] | null>(null)
  const [error, setError] = useState<ErrorMostrable>('')
  const [calculando, setCalculando] = useState<string | null>(null)
  const ultimo = useRef('')

  const cargarCoberturas = () =>
    Promise.all(detalle.certificados.map(c => obtenerCoberturas(idepol, c.numero))).then(r => setCoberturas(r.flat())).catch(e => setError(leerError(e, 'No pudimos cargar las coberturas.')))

  const calcular = async (codigo: string) => {
    ultimo.current = codigo
    setCalculando(codigo); setError('')
    try {
      const p = await tarificar(idepol, codigo)
      setForma(codigo); setPrima(p); setVigente(true); setExactas(x => ({ ...x, [codigo]: p })); alTarificar(p)
      setCalculando(null)
      await cargarCoberturas()
    } catch (e) {
      setError(leerError(e, 'No pudimos calcular la prima.'))
      setCalculando(null)
    }
  }

  useEffect(() => {
    let vivo = true
    obtenerFormasPago(idepol).then(f => {
      if (!vivo) return
      setFormas(f)
      const grabada = f.find(x => mismaForma(x.codigo, primaInicial.formaPago))
      if (grabada && primaInicial.calculada && !desactualizada) {
        // Ya calculada con esta forma: se muestra tal cual, sin volver a llamar a TARIFICA.
        setForma(grabada.codigo); setExactas({ [grabada.codigo]: primaInicial }); void cargarCoberturas()
        return
      }
      const auto = (desactualizada && grabada) || formaInicial(f)
      if (auto) void calcular(auto.codigo)
    }).catch(e => vivo && setError(leerError(e, 'No pudimos cargar las formas de pago.')))
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idepol])

  const elegir = (codigo: string) => {
    if (calculando) return
    if (codigo === forma && vigente) return // ya está calculada con esta forma
    void calcular(codigo)
  }

  const ocupado = calculando !== null
  const formaActual = formas?.find(f => f.codigo === forma)

  return (
    <section aria-labelledby="t-cot">
      <h2 id="t-cot">Cotización</h2>
      <AvisoError error={error} alReintentar={ultimo.current ? () => void calcular(ultimo.current) : undefined} reintentando={ocupado} />
      <h3 className="subtitulo">Forma de pago</h3>
      {!formas ? <Esqueleto alto={80} /> : formas.length === 0 ? <AvisoError error="Este plan no tiene formas de pago disponibles. Revisa que los datos particulares estén guardados." /> : (
        <div className="opciones formas-pago" role="radiogroup" aria-label="Forma de pago">
          {formas.map(f => {
            const exacta = exactas[f.codigo]
            const estaCalculando = calculando === f.codigo
            const base = exacta ?? (vigente ? prima : null)
            return (
              <button key={f.codigo} type="button" role="radio" aria-checked={forma === f.codigo} aria-busy={estaCalculando || undefined}
                className={`opcion forma-pago${forma === f.codigo ? ' elegida' : ''}`} disabled={ocupado && !estaCalculando} onClick={() => elegir(f.codigo)}>
                <span>{f.nombre}</span>
                <span className="texto-suave sub">{f.giros} {f.giros === 1 ? 'pago' : 'pagos'}</span>
                {estaCalculando
                  ? <span className="cuota-aprox"><span className="girando" aria-hidden="true" /> Calculando…</span>
                  : base && (
                    <span className={`cuota-aprox${exacta ? '' : ' estimada'}`}>
                      {exacta
                        ? f.giros > 1 && exacta.montoCuota ? `${dinero(exacta.montoCuota, m)} c/u` : dinero(exacta.total, m)
                        : `≈ ${dinero(base.total / Math.max(1, f.giros), m)}${f.giros > 1 ? ' c/u' : ''}`}
                      <span className="etiqueta-cifra">{exacta ? 'Calculado' : 'Estimado'}</span>
                    </span>
                  )}
              </button>
            )
          })}
        </div>
      )}
      {vigente && formas && formas.length > 1 && Object.keys(exactas).length < formas.length && (
        <p className="texto-suave nota-campos">«Estimado» es la prima actual dividida entre los pagos; al elegir esa forma se calcula el monto exacto.</p>
      )}

      {vigente && (
        <>
          <ResumenPrima prima={prima} />
          {formaActual && <p className="texto-suave nota-campos">Calculada con <strong>{formaActual.nombre}</strong>.</p>}
          {coberturas && coberturas.length > 0 && <TablaCoberturas coberturas={coberturas} moneda={m} />}
        </>
      )}
      <div className="acciones-paso">
        <Boton variante="texto" onClick={alAtras}>← Atrás</Boton>
        <Boton className="empuja" disabled={!vigente || ocupado} onClick={alContinuar}>Continuar</Boton>
      </div>
    </section>
  )
}
