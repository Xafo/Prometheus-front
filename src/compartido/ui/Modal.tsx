import { useEffect, useRef, type ReactNode } from 'react'

type Props = { titulo: string; children: ReactNode; acciones: ReactNode; alCerrar?: () => void }

/** Diálogo accesible: enfoque inicial en el diálogo, Escape lo cierra (si alCerrar existe). */
export function Modal({ titulo, children, acciones, alCerrar }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return (
    <div className="modal-fondo">
      <div
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        onKeyDown={e => { if (e.key === 'Escape' && alCerrar) alCerrar() }}
      >
        <h2>{titulo}</h2>
        {children}
        <div className="modal-acciones">{acciones}</div>
      </div>
    </div>
  )
}
