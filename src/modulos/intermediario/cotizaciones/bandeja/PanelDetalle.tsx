import { useEffect, useRef } from 'react'
import { Boton, Insignia } from '../../../../compartido/ui'
import { etapaVisible, fechaCorta, monto } from './presentacion'
import type { Cotizacion } from './tipos'

type Props = { cotizacion: Cotizacion; alCerrar: () => void; alPdf: () => void; alCorreo: () => void; alContinuar: () => void; generando: boolean }

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return <div className="dato"><dt>{etiqueta}</dt><dd>{valor.trim() || '—'}</dd></div>
}

export function PanelDetalle({ cotizacion: c, alCerrar, alPdf, alCorreo, alContinuar, generando }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus() }, [c.idepol])
  const et = etapaVisible(c.etapa)
  return (
    <div className="panel-fondo" onMouseDown={e => { if (e.target === e.currentTarget) alCerrar() }}>
      <aside ref={ref} className="panel" role="dialog" aria-modal="true" aria-label={`Detalle de la cotización ${c.idepol}`} tabIndex={-1}
        onKeyDown={e => { if (e.key === 'Escape') alCerrar() }}>
        <header className="panel-cabecera">
          <div>
            <h2>Cotización {c.idepol}</h2>
            <span className="texto-suave">{c.plan}</span>
          </div>
          <button type="button" className="panel-cerrar" aria-label="Cerrar detalle" onClick={alCerrar}>✕</button>
        </header>
        <div className="panel-cuerpo">
          <p><Insignia tono={et.tono}>{et.texto}</Insignia></p>

          <h3>Prima</h3>
          <dl className="datos">
            <Dato etiqueta="Prima neta" valor={monto(c, c.primaNeta)} />
            <Dato etiqueta="Gastos de emisión" valor={monto(c, c.gastosEmision)} />
            <Dato etiqueta="Recargos" valor={monto(c, c.recargos)} />
            <Dato etiqueta="Impuesto" valor={monto(c, c.impuesto)} />
          </dl>
          <p className="total">Total <strong>{monto(c, c.primaTotal)}</strong></p>

          <h3>Cliente</h3>
          <dl className="datos">
            <Dato etiqueta="Nombre" valor={c.cliente} />
            <Dato etiqueta="Documento" valor={c.documento} />
            <Dato etiqueta="Teléfono" valor={c.telefono} />
            <Dato etiqueta="Celular" valor={c.celular} />
            <Dato etiqueta="Correo" valor={c.email} />
            <Dato etiqueta="Dirección" valor={c.direccion} />
          </dl>

          <h3>Gestión</h3>
          <dl className="datos">
            <Dato etiqueta="Fecha de ingreso" valor={fechaCorta(c.fechaIngreso)} />
            <Dato etiqueta="Agente" valor={c.agente} />
            <Dato etiqueta="Sucursal" valor={c.sucursal} />
            <Dato etiqueta="Punto de servicio" valor={c.descPuntoServicio} />
            <Dato etiqueta="Moneda" valor={c.moneda} />
            <Dato etiqueta="N.º de gestión" valor={c.gestion > 0 ? String(c.gestion) : ''} />
          </dl>
        </div>
        <footer className="panel-pie">
          <Boton onClick={alPdf} cargando={generando}>Descargar PDF</Boton>
          <Boton variante="secundario" onClick={alCorreo}>Enviar por correo</Boton>
          <Boton variante="texto" onClick={alContinuar}>Continuar cotización</Boton>
        </footer>
      </aside>
    </div>
  )
}
