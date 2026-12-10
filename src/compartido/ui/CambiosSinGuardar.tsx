import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Boton } from './Boton'
import { Modal } from './Modal'

/** Un formulario con cambios pendientes; guardar devuelve true si quedó guardado. */
type Pendiente = { guardar?: () => Promise<boolean> }

type Contexto = {
  /** Marca (o desmarca con null) que el formulario `id` tiene cambios sin guardar. */
  marcar: (id: string, pendiente: Pendiente | null) => void
  /** Ejecuta la acción; si hay cambios sin guardar, primero pregunta (Guardar / Descartar / Seguir aquí). */
  confirmar: (accion: () => void) => void
  hayPendientes: () => boolean
}

const Ctx = createContext<Contexto>({ marcar: () => {}, confirmar: a => a(), hayPendientes: () => false })

export function ProveedorCambios({ children }: { children: ReactNode }) {
  const pendientes = useRef(new Map<string, Pendiente>())
  const [pregunta, setPregunta] = useState<(() => void) | null>(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    // Al cerrar o recargar la pestaña, el navegador muestra su propio aviso.
    const antes = (e: BeforeUnloadEvent) => { if (pendientes.current.size > 0) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', antes)
    return () => window.removeEventListener('beforeunload', antes)
  }, [])

  const marcar = useCallback((id: string, p: Pendiente | null) => {
    if (p) pendientes.current.set(id, p); else pendientes.current.delete(id)
  }, [])
  const confirmar = useCallback((accion: () => void) => {
    if (pendientes.current.size === 0) accion(); else setPregunta(() => accion)
  }, [])
  const valor = useMemo(() => ({ marcar, confirmar, hayPendientes: () => pendientes.current.size > 0 }), [marcar, confirmar])

  const puedeGuardar = [...pendientes.current.values()].every(p => p.guardar)
  const seguir = () => { const a = pregunta; setPregunta(null); a?.() }
  const guardarYSeguir = async () => {
    setGuardando(true)
    try {
      for (const p of [...pendientes.current.values()]) if (!(await p.guardar!())) { setPregunta(null); return }
      pendientes.current.clear(); seguir()
    } finally { setGuardando(false) }
  }

  return (
    <Ctx.Provider value={valor}>
      {children}
      {pregunta && (
        <Modal titulo="Tienes cambios sin guardar" alCerrar={() => setPregunta(null)} acciones={<>
          <Boton variante="texto" onClick={() => setPregunta(null)}>Seguir aquí</Boton>
          <Boton variante="secundario" onClick={() => { pendientes.current.clear(); seguir() }}>Descartar</Boton>
          {puedeGuardar && <Boton cargando={guardando} onClick={guardarYSeguir}>Guardar y continuar</Boton>}
        </>}>
          <p>Si sales ahora, se pierde lo que escribiste desde la última vez que guardaste.</p>
        </Modal>
      )}
    </Ctx.Provider>
  )
}

export const useCambios = () => useContext(Ctx)

/** Registra los cambios pendientes de un formulario mientras `pendiente` sea true; se limpia al desmontar. */
export function useCambiosSinGuardar(id: string, pendiente: boolean, guardar?: () => Promise<boolean>) {
  const { marcar } = useCambios()
  const g = useRef(guardar)
  g.current = guardar
  useEffect(() => {
    marcar(id, pendiente ? { guardar: g.current ? () => g.current!() : undefined } : null)
    return () => marcar(id, null)
  }, [id, pendiente, marcar])
}
