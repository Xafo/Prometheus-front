import { Link } from 'react-router'
import CotizadorPublico from './CotizadorPublico'

/** /cotizar: el Cotizador Público sin sesión, con su propia carcasa de marca (D-23). */
export default function PaginaPublica() {
  const base = import.meta.env.BASE_URL
  return (
    <div className="publico">
      <header className="barra publico-barra">
        <img src={`${base}logo-blanco.png`} alt="Ficohsa Seguros" className="barra-logo" />
        <span className="barra-producto">Cotiza tu seguro</span>
        <Link to="/" className="publico-entrar">¿Eres intermediario? Inicia sesión</Link>
      </header>
      <main className="publico-principal">
        <div className="publico-encabezado">
          <h1>Cotiza en minutos</h1>
          <p>Elige el plan, escribe los datos y obtén una cifra de referencia al instante.</p>
        </div>
        <div className="tarjeta tarjeta-marca publico-tarjeta">
          <CotizadorPublico />
        </div>
      </main>
      <footer className="publico-pie no-imprimir">
        <span>Desarrollado por</span>
        <img src={`${base}logo-canales-digitales.svg`} alt="Canales Digitales — Seguros Regional" />
      </footer>
    </div>
  )
}
