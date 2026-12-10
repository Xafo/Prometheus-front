import { useState } from 'react'
import { Link } from 'react-router'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { Boton, useToast } from '../../../../compartido/ui'
import { descargarPdf } from '../bandeja/api'
import { descargar } from '../bandeja/presentacion'
import { ModalCorreo } from '../bandeja/ModalCorreo'
import { ResumenPrima } from './PasoCotizacion'
import type { DetalleCotizador, Prima } from './tipos'

export function PasoFinalizar({ detalle, prima, alNueva, alAtras, planNombre }: { planNombre?: string; detalle: DetalleCotizador; prima: Prima; alNueva: () => void; alAtras: () => void }) {
  const toast = useToast()
  const [generando, setGenerando] = useState(false)
  const [correo, setCorreo] = useState(false)
  const c = detalle.cotizacion

  const pdf = async () => {
    setGenerando(true)
    try {
      const { blob, nombre } = await descargarPdf(c.idepol)
      descargar(blob, nombre)
    } catch (e) {
      toast(e instanceof ErrorApi && e.estado === 429 ? 'Demasiadas descargas seguidas. Espera un minuto.' : 'No pudimos generar el PDF. Intenta de nuevo.', 'error')
    } finally { setGenerando(false) }
  }

  return (
    <section aria-labelledby="t-fin">
      <div className="exito-hero">
        <span className="exito-icono" aria-hidden="true">✓</span>
        <h2 id="t-fin">Cotización {c.idepol} guardada</h2>
        <p className="texto-suave">{c.cliente} · {planNombre ?? c.plan}</p>
      </div>
      <ResumenPrima prima={prima} />
      <div className="acciones-paso acciones-centro">
        <Boton cargando={generando} onClick={pdf}>Descargar PDF</Boton>
        <Boton variante="secundario" onClick={() => setCorreo(true)}>Enviar por correo</Boton>
      </div>
      <div className="acciones-paso acciones-centro">
        <Boton variante="texto" onClick={alAtras}>← Volver a la prima</Boton>
        <Boton variante="texto" onClick={alNueva}>Nueva cotización</Boton>
        <Link to="/intermediario/cotizaciones/bandeja" className="boton boton-texto">Ir a la bandeja</Link>
      </div>
      {correo && <ModalCorreo cotizacion={c} alCerrar={() => setCorreo(false)} alEnviado={e => { setCorreo(false); toast(`Cotización enviada a ${e}`, 'exito') }} />}
    </section>
  )
}
