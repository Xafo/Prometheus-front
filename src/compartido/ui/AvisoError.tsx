import { useState } from 'react'
import type { ErrorMostrable } from '../api/errores'
import { Boton } from './Boton'

type Props = { error: ErrorMostrable | null | undefined; alReintentar?: () => void; reintentando?: boolean }

/**
 * Aviso de error uniforme (D-20): qué pasó, qué hacer, "Reintentar" cuando sirve
 * y la referencia que soporte busca en el log, con botón para copiarla.
 */
export function AvisoError({ error, alReintentar, reintentando }: Props) {
  const [copiado, setCopiado] = useState(false)
  if (!error) return null
  const e = typeof error === 'string' ? { mensaje: error, sugerencia: '', referencia: null, reintentable: false } : error

  const copiar = async () => {
    try { await navigator.clipboard.writeText(e.referencia ?? ''); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sin portapapeles: la referencia sigue visible */ }
  }

  return (
    <div className="alerta alerta-error aviso-error" role="alert">
      <span className="aviso-error-icono" aria-hidden="true">!</span>
      <div className="aviso-error-texto">
        <strong>{e.mensaje}</strong>
        {e.sugerencia && <span>{e.sugerencia}</span>}
        {e.referencia && (
          <span className="aviso-error-ref">
            Referencia para soporte: <code>{e.referencia}</code>
            <button type="button" className="enlace-boton" onClick={copiar}>{copiado ? 'Copiada' : 'Copiar'}</button>
          </span>
        )}
      </div>
      {alReintentar && e.reintentable && <Boton variante="secundario" cargando={reintentando} onClick={alReintentar}>Reintentar</Boton>}
    </div>
  )
}
