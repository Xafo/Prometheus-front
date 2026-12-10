import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { cerrarSesion, obtenerMenu, obtenerSesion, type DatosSesion, type OpcionMenu } from '../compartido/api/auth'
import { registrarAlExpirarSesion } from '../compartido/api/cliente'

type Estado =
  | { fase: 'cargando' }
  | { fase: 'anonimo'; motivo?: 'expirada' }
  | { fase: 'activa'; sesion: DatosSesion; menu: OpcionMenu[] }

type Valor = {
  estado: Estado
  /** Vuelve a leer sesión y menú (después del login, o al pulsar "Seguir conectado"). */
  recargar: () => Promise<void>
  salir: () => Promise<void>
}

const Contexto = createContext<Valor | null>(null)

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'cargando' })

  const recargar = useCallback(async () => {
    try {
      const sesion = await obtenerSesion()
      const menu = await obtenerMenu()
      setEstado({ fase: 'activa', sesion, menu })
    } catch {
      setEstado({ fase: 'anonimo' })
    }
  }, [])

  const salir = useCallback(async () => {
    try { await cerrarSesion() } finally { setEstado({ fase: 'anonimo' }) }
  }, [])

  useEffect(() => {
    registrarAlExpirarSesion(() => setEstado(e => (e.fase === 'activa' ? { fase: 'anonimo', motivo: 'expirada' } : e)))
    void recargar()
    return () => registrarAlExpirarSesion(null)
  }, [recargar])

  const valor = useMemo(() => ({ estado, recargar, salir }), [estado, recargar, salir])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSesion(): Valor {
  const v = useContext(Contexto)
  if (!v) throw new Error('useSesion requiere ProveedorSesion')
  return v
}
