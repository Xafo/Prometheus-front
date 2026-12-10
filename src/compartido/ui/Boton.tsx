import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'primario' | 'secundario' | 'texto'
  cargando?: boolean
  bloque?: boolean
}

export function Boton({ variante = 'primario', cargando, bloque, children, disabled, className = '', ...resto }: Props) {
  return (
    <button
      className={`boton boton-${variante}${bloque ? ' boton-bloque' : ''} ${className}`.trim()}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...resto}
    >
      {cargando && <span className="girando" aria-hidden="true" />}
      {children}
    </button>
  )
}
