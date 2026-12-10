import { useEffect, useState } from 'react'
import { obtenerUltimaActividad } from '../compartido/api/cliente'
import { Boton, Modal } from '../compartido/ui'
import { debeAvisar, segundosRestantes } from './vencimiento'
import { useSesion } from './Sesion'

/** Avisa antes de que venza la sesión y permite renovarla (GET /api/sesion la renueva en el servidor). */
export function AvisoVencimiento({ minutos }: { minutos: number }) {
  const { recargar, salir } = useSesion()
  const [restantes, setRestantes] = useState(() => segundosRestantes(obtenerUltimaActividad(), minutos, Date.now()))

  useEffect(() => {
    const t = setInterval(() => setRestantes(segundosRestantes(obtenerUltimaActividad(), minutos, Date.now())), 1000)
    return () => clearInterval(t)
  }, [minutos])

  useEffect(() => {
    if (restantes === 0) void salir()
  }, [restantes, salir])

  if (!debeAvisar(restantes, minutos) || restantes === 0) return null
  const mm = Math.floor(restantes / 60)
  const ss = String(restantes % 60).padStart(2, '0')
  return (
    <Modal
      titulo="Tu sesión está por vencer"
      acciones={
        <>
          <Boton variante="texto" onClick={() => void salir()}>Cerrar sesión</Boton>
          <Boton onClick={() => void recargar()}>Seguir conectado</Boton>
        </>
      }
    >
      <p>Por seguridad, la sesión se cerrará por inactividad en <strong>{mm}:{ss}</strong>.</p>
    </Modal>
  )
}
