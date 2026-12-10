import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type Tono = 'info' | 'exito' | 'error'
type Aviso = { id: number; texto: string; tono: Tono }
const Contexto = createContext<(texto: string, tono?: Tono) => void>(() => {})

export function ProveedorToast({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const mostrar = useCallback((texto: string, tono: Tono = 'info') => {
    const id = Date.now() + Math.random()
    setAvisos(a => [...a, { id, texto, tono }])
    setTimeout(() => setAvisos(a => a.filter(x => x.id !== id)), 4000)
  }, [])
  const valor = useMemo(() => mostrar, [mostrar])
  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="toasts" aria-live="polite">
        {avisos.map(a => <div key={a.id} className={`toast toast-${a.tono}`}>{a.texto}</div>)}
      </div>
    </Contexto.Provider>
  )
}

export const useToast = () => useContext(Contexto)
