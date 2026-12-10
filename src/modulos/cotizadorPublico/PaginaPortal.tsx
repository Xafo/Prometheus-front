import CotizadorPublico from './CotizadorPublico'

/** El Cotizador Público dentro del portal (menú «Cotizador público»), para todos los intermediarios. */
export default function PaginaPortal() {
  return (
    <>
      <div className="cp-encabezado">
        <div>
          <h1>Cotizador público</h1>
          <p className="texto-suave">Una cifra rápida de referencia. No crea una cotización en Oracle ni aparece en la bandeja.</p>
        </div>
      </div>
      <div className="tarjeta tarjeta-marca"><CotizadorPublico /></div>
    </>
  )
}
