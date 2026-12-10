import { useEffect, useRef, useState } from 'react'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { Alerta, Boton, Campo } from '../../../../compartido/ui'
import { buscarCliente } from './api'
import { leerError } from './errores'
import type { ClienteVerificado } from './tipos'

export type DatosCliente = { identidad: string; nombre: string; telefono: string; celular: string; email: string; direccion: string }
export const clienteVacio: DatosCliente = { identidad: '', nombre: '', telefono: '', celular: '', email: '', direccion: '' }

/** Misma regla del servidor (que sigue siendo la que manda): 13 dígitos, departamento 01–18, no todos iguales. */
export function validarIdentidad(v: string): string | null {
  if (!/^\d{13}$/.test(v)) return 'La identidad debe tener 13 dígitos, sin guiones.'
  const d = Number(v.slice(0, 2))
  if (d < 1 || d > 18) return 'Identidad no válida.'
  if (/^(\d)\1+$/.test(v)) return 'Identidad no válida.'
  return null
}

export function PasoCliente({ datos, alCambiar, alContinuar, alAtras }: { datos: DatosCliente; alCambiar: (d: DatosCliente) => void; alContinuar: () => void; alAtras: () => void }) {
  const [buscando, setBuscando] = useState(false)
  const [encontrado, setEncontrado] = useState<ClienteVerificado | null>(null)
  const [aviso, setAviso] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const ultima = useRef('')
  const poner = (k: keyof DatosCliente, v: string) => alCambiar({ ...datos, [k]: v })

  const buscar = async () => {
    ultima.current = datos.identidad
    const e = validarIdentidad(datos.identidad)
    if (e) { setErrores({ identidad: e }); return }
    setErrores({}); setAviso(''); setEncontrado(null); setBuscando(true)
    try {
      const c = await buscarCliente(datos.identidad)
      setEncontrado(c)
      if (!c.bloqueado) alCambiar({ ...datos, nombre: c.nombre || datos.nombre, telefono: c.telefono || datos.telefono, celular: c.celular || datos.celular, email: c.email || datos.email, direccion: c.direccion || datos.direccion })
    } catch (err) {
      const r = leerError(err)
      if (err instanceof ErrorApi && err.estado === 404) setAviso('No encontramos al cliente. Escribe sus datos para continuar.')
      else setErrores({ identidad: r.mensaje })
    } finally { setBuscando(false) }
  }

  // Al completar los 13 dígitos se busca solo: un clic menos.
  useEffect(() => {
    if (datos.identidad.length === 13 && ultima.current !== datos.identidad) void buscar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos.identidad])

  const continuar = () => {
    const e: Record<string, string> = {}
    if (datos.identidad && validarIdentidad(datos.identidad)) e.identidad = validarIdentidad(datos.identidad)!
    if (datos.nombre.trim().length < 2) e.nombre = 'Escribe el nombre del cliente.'
    if (datos.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.email)) e.email = 'Correo no válido.'
    setErrores(e)
    if (Object.keys(e).length === 0 && !encontrado?.bloqueado) alContinuar()
  }

  return (
    <section aria-labelledby="t-cliente">
      <h2 id="t-cliente">Datos del cliente</h2>
      <div className="fila-busqueda">
        <Campo etiqueta="Identidad" inputMode="numeric" maxLength={13} value={datos.identidad} error={errores.identidad}
          ayuda="13 dígitos, sin guiones. Buscamos al cliente automáticamente."
          onChange={e => { poner('identidad', e.target.value.replace(/\D/g, '')); setEncontrado(null) }}
          onKeyDown={e => { if (e.key === 'Enter') buscar() }} />
        <Boton variante="secundario" cargando={buscando} onClick={buscar} className="boton-buscar">Buscar</Boton>
      </div>
      {encontrado?.bloqueado && <Alerta tipo="error">Este cliente no se puede cotizar por política de la institución. Comunícate con tu ejecutivo.</Alerta>}
      {encontrado?.esGenerico && !encontrado.bloqueado && <Alerta tipo="info">Es una persona jurídica o un cliente nuevo: la cotización se registrará con el cliente genérico y usarás los datos que escribas.</Alerta>}
      {encontrado && !encontrado.bloqueado && !encontrado.esGenerico && <Alerta tipo="exito"><span>Cliente encontrado: {encontrado.nombre}.</span></Alerta>}
      {aviso && <Alerta tipo="info">{aviso}</Alerta>}
      <div className="rejilla">
        <Campo etiqueta="Nombre completo" value={datos.nombre} maxLength={100} error={errores.nombre} onChange={e => poner('nombre', e.target.value)} />
        <Campo etiqueta="Correo electrónico" type="email" value={datos.email} maxLength={100} error={errores.email} onChange={e => poner('email', e.target.value)} />
        <Campo etiqueta="Teléfono" type="tel" value={datos.telefono} maxLength={20} onChange={e => poner('telefono', e.target.value)} />
        <Campo etiqueta="Celular" type="tel" value={datos.celular} maxLength={20} onChange={e => poner('celular', e.target.value)} />
        <Campo etiqueta="Dirección" className="ancho" value={datos.direccion} maxLength={200} onChange={e => poner('direccion', e.target.value)} />
      </div>
      <div className="acciones-paso">
        <Boton variante="texto" onClick={alAtras}>← Atrás</Boton>
        <Boton className="empuja" onClick={continuar} disabled={!!encontrado?.bloqueado}>Continuar</Boton>
      </div>
    </section>
  )
}
