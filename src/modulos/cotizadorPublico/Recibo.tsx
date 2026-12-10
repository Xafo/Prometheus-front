import { dinero } from '../../compartido/formato/dinero'
import type { Contacto, Oferta, ResultadoCotizacion } from './tipos'

export const LEYENDA = 'Cifra referencial calculada con la tarifa vigente. No constituye una cotización formal ni compromete a Ficohsa Seguros; la prima final se confirma al emitir.'

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-HN', { day: '2-digit', month: 'long', year: 'numeric' })

/** Recibo de la cotización referencial: encabezado con el degradado de marca, desglose, datos y leyenda. Se imprime tal cual. */
export function Recibo({ resultado, oferta, contacto }: { resultado: ResultadoCotizacion; oferta: Oferta; contacto: Contacto }) {
  const m = resultado.moneda
  return (
    <article className="recibo-cp" aria-labelledby="recibo-titulo">
      <header className="recibo-cp-encabezado">
        <div>
          <span className="recibo-cp-ceja">Cotización referencial</span>
          <h2 id="recibo-titulo">{oferta.planNombre}</h2>
          <p>{fecha(resultado.fecha)}{contacto.nombre ? ` · Para ${contacto.nombre}` : ''}</p>
        </div>
        <div className="recibo-cp-total">
          <span>Prima total</span>
          <strong>{dinero(oferta.total, m)}</strong>
        </div>
      </header>
      <div className="recibo-cp-cuerpo">
        <table className="recibo-cp-tabla">
          <caption className="solo-lectores">Desglose de la prima</caption>
          <tbody>
            {oferta.desglose.map(l => <tr key={l.orden}><td>{l.descripcion}</td><td className="num">{dinero(l.monto, m)}</td></tr>)}
            <tr className="recibo-cp-fila-total"><td>Total</td><td className="num">{dinero(oferta.total, m)}</td></tr>
          </tbody>
        </table>
        {resultado.datos.length > 0 && (
          <dl className="recibo-cp-datos" aria-label="Datos cotizados">
            {resultado.datos.map(d => <div key={d.campo}><dt>{d.etiqueta}</dt><dd>{d.valor}</dd></div>)}
          </dl>
        )}
        {(contacto.correo || contacto.telefono) && (
          <p className="texto-suave recibo-cp-contacto">Contacto: {[contacto.correo, contacto.telefono].filter(Boolean).join(' · ')}</p>
        )}
        <p className="recibo-cp-leyenda">{LEYENDA}</p>
        <p className="recibo-cp-version texto-suave">Tarifa versión {oferta.version}</p>
      </div>
    </article>
  )
}

/** Los demás planes del agrupador con los mismos datos; elegir uno lo pasa al recibo. */
export function Comparativo({ resultado, elegida, alElegir }: { resultado: ResultadoCotizacion; elegida: string; alElegir: (plan: string) => void }) {
  const todas = [resultado.oferta, ...resultado.alternativas]
  if (todas.length < 2) return null
  const minima = Math.min(...todas.map(o => o.total))
  return (
    <section className="comparativo-cp no-imprimir" aria-labelledby="t-comparativo">
      <h3 id="t-comparativo">Compara con otros planes{resultado.agrupador ? ` de ${resultado.agrupador}` : ''}</h3>
      <div className="comparativo-cp-lista" role="radiogroup" aria-label="Planes comparados">
        {todas.map(o => (
          <button key={o.plan} type="button" role="radio" aria-checked={o.plan === elegida}
            className={`comparativo-cp-opcion${o.plan === elegida ? ' elegida' : ''}`} onClick={() => alElegir(o.plan)}>
            <span className="comparativo-cp-nombre">{o.planNombre}</span>
            <strong>{dinero(o.total, resultado.moneda)}</strong>
            {o.total === minima && <span className="insignia insignia-exito">Menor prima</span>}
          </button>
        ))}
      </div>
    </section>
  )
}
