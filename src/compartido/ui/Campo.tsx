import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  etiqueta: string
  ayuda?: string
  error?: string
  /** Contenido a la derecha del input (p. ej. botón mostrar/ocultar). */
  extremo?: ReactNode
}

export function Campo({ etiqueta, ayuda, error, extremo, className = '', ...input }: Props) {
  const id = useId()
  const idAyuda = `${id}-ayuda`
  const idError = `${id}-error`
  return (
    <div className={`campo${error ? ' campo-error' : ''} ${className}`.trim()}>
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-control">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={[ayuda ? idAyuda : '', error ? idError : ''].filter(Boolean).join(' ') || undefined}
          {...input}
        />
        {extremo}
      </div>
      {ayuda && !error && <span id={idAyuda} className="campo-ayuda">{ayuda}</span>}
      {error && <span id={idError} className="campo-mensaje-error" role="alert">{error}</span>}
    </div>
  )
}
