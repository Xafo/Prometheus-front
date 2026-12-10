import { useEffect, useRef, useState } from 'react'

export type AccionMenu = { etiqueta: string; alElegir: () => void; deshabilitada?: boolean }

/** Menú desplegable de acciones de fila. Cierra con Escape o al hacer clic fuera. */
export function MenuAcciones({ etiqueta, acciones }: { etiqueta: string; acciones: AccionMenu[] }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierto(false) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierto])

  return (
    <div className="menu-acciones" ref={raiz}>
      <button type="button" className="menu-acciones-boton" aria-label={etiqueta} aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto(a => !a)}>⋯</button>
      {abierto && (
        <ul className="menu-acciones-lista" role="menu">
          {acciones.map(a => (
            <li key={a.etiqueta} role="none">
              <button type="button" role="menuitem" disabled={a.deshabilitada} onClick={() => { setAbierto(false); a.alElegir() }}>{a.etiqueta}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
