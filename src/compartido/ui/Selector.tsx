import { useId, type SelectHTMLAttributes } from 'react'

export type OpcionSelector = { codigo: string; descripcion: string }

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'onChange' | 'value'> & {
  etiqueta: string
  opciones: OpcionSelector[]
  valor: string
  alCambiar: (valor: string) => void
  placeholder?: string
  ayuda?: string
  error?: string
}

/** Lista desplegable con etiqueta, ayuda y error accesibles (el select nativo conserva teclado y móvil). */
export function Selector({ etiqueta, opciones, valor, alCambiar, placeholder = 'Selecciona…', ayuda, error, className = '', ...resto }: Props) {
  const id = useId()
  return (
    <div className={`campo${error ? ' campo-error' : ''} ${className}`.trim()}>
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-control">
        <select
          id={id}
          value={valor}
          onChange={e => alCambiar(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined}
          {...resto}
        >
          <option value="">{placeholder}</option>
          {opciones.map(o => <option key={o.codigo} value={o.codigo}>{o.descripcion}</option>)}
        </select>
      </div>
      {ayuda && !error && <span id={`${id}-ayuda`} className="campo-ayuda">{ayuda}</span>}
      {error && <span id={`${id}-error`} className="campo-mensaje-error" role="alert">{error}</span>}
    </div>
  )
}
