import { Insignia, MenuAcciones, Esqueleto } from '../../../../compartido/ui'
import { etapaVisible, fechaCorta, monto } from './presentacion'
import type { CampoOrden, Cotizacion } from './tipos'

type Props = {
  filas: Cotizacion[] | null
  orden: CampoOrden
  desc: boolean
  alOrdenar: (c: CampoOrden) => void
  generando: number | null
  alVer: (c: Cotizacion) => void
  alPdf: (c: Cotizacion) => void
  alCorreo: (c: Cotizacion) => void
  alContinuar: (c: Cotizacion) => void
}

const COLUMNAS: { id: CampoOrden | null; texto: string; clase?: string }[] = [
  { id: 'idepol', texto: 'N.º' },
  { id: 'fechaIngreso', texto: 'Fecha' },
  { id: 'cliente', texto: 'Cliente' },
  { id: 'plan', texto: 'Producto / plan' },
  { id: 'primaTotal', texto: 'Prima total', clase: 'num' },
  { id: null, texto: 'Etapa' },
  { id: null, texto: 'Acciones', clase: 'acciones' },
]

export function TablaBandeja({ filas, orden, desc, alOrdenar, generando, alVer, alPdf, alCorreo, alContinuar }: Props) {
  return (
    <div className="tabla-envoltura">
      <table className="tabla">
        <thead>
          <tr>
            {COLUMNAS.map(c => (
              <th key={c.texto} className={c.clase} aria-sort={c.id && c.id === orden ? (desc ? 'descending' : 'ascending') : undefined}>
                {c.id
                  ? <button type="button" className="orden" onClick={() => alOrdenar(c.id!)}>{c.texto}{c.id === orden ? (desc ? ' ↓' : ' ↑') : ''}</button>
                  : c.texto}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas === null
            ? Array.from({ length: 8 }, (_, i) => (
              <tr key={i} aria-hidden="true">{COLUMNAS.map(c => <td key={c.texto}><Esqueleto alto={14} /></td>)}</tr>
            ))
            : filas.map(c => {
              const et = etapaVisible(c.etapa)
              return (
                <tr key={c.idepol}>
                  <td data-etiqueta="N.º"><button type="button" className="enlace" onClick={() => alVer(c)}>{c.idepol}</button></td>
                  <td data-etiqueta="Fecha">{fechaCorta(c.fechaIngreso)}</td>
                  <td data-etiqueta="Cliente"><span className="cliente">{c.cliente}</span><span className="texto-suave sub">{c.documento}</span></td>
                  <td data-etiqueta="Plan"><span>{c.plan}</span><span className="texto-suave sub">{c.codProd}</span></td>
                  <td data-etiqueta="Prima total" className="num">{monto(c, c.primaTotal)}</td>
                  <td data-etiqueta="Etapa"><Insignia tono={et.tono}>{et.texto}</Insignia></td>
                  <td className="acciones" data-etiqueta="Acciones">
                    {generando === c.idepol
                      ? <span className="texto-suave" role="status">Generando PDF…</span>
                      : <MenuAcciones etiqueta={`Acciones de la cotización ${c.idepol}`} acciones={[
                        { etiqueta: 'Ver detalle', alElegir: () => alVer(c) },
                        { etiqueta: 'Descargar PDF', alElegir: () => alPdf(c) },
                        { etiqueta: 'Enviar por correo', alElegir: () => alCorreo(c) },
                        { etiqueta: 'Continuar cotización', alElegir: () => alContinuar(c) },
                      ]} />}
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </div>
  )
}
