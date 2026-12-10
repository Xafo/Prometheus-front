import { useState, type FormEvent } from 'react'
import { Alerta, Boton, Campo, Modal } from '../../../../compartido/ui'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { enviarPorCorreo } from './api'
import type { Cotizacion } from './tipos'

const CORREO = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/

type Props = { cotizacion: Cotizacion; alCerrar: () => void; alEnviado: (correo: string) => void }

/** Precargado con el correo del cliente; la validación definitiva la hace el servidor. */
export function ModalCorreo({ cotizacion: c, alCerrar, alEnviado }: Props) {
  const [correo, setCorreo] = useState(c.email.trim())
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const valido = CORREO.test(correo.trim())

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valido) return
    setEnviando(true)
    setError(null)
    try {
      await enviarPorCorreo(c.idepol, correo.trim())
      alEnviado(correo.trim())
    } catch (err) {
      setError(err instanceof ErrorApi && err.estado === 429 ? 'Demasiados envíos seguidos. Espera un minuto.' : 'No pudimos enviar el correo. Intenta de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <Modal
      titulo={`Enviar cotización ${c.idepol}`}
      alCerrar={alCerrar}
      acciones={
        <>
          <Boton type="button" variante="texto" onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-correo" cargando={enviando} disabled={!valido}>Enviar</Boton>
        </>
      }
    >
      <form id="form-correo" onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <p className="texto-suave">Se enviará la cotización de {c.cliente.toLowerCase()} a este correo.</p>
        <Campo etiqueta="Correo del destinatario" type="email" value={correo} onChange={e => setCorreo(e.target.value)} autoFocus
          error={correo && !valido ? 'Escribe un correo válido.' : undefined} />
      </form>
    </Modal>
  )
}
