import { useState, type FormEvent } from 'react'
import { cambiarClave, iniciarSesion } from '../compartido/api/auth'
import { Alerta, Boton, Campo } from '../compartido/ui'
import { useSesion } from './Sesion'

type Paso = { tipo: 'ingreso' } | { tipo: 'cambio'; usuario: string }

export function Login({ expirada }: { expirada?: boolean }) {
  const { recargar } = useSesion()
  const [paso, setPaso] = useState<Paso>({ tipo: 'ingreso' })
  return (
    <main className="login">
      <section className="login-panel" aria-labelledby="titulo-login">
        <img src={`${import.meta.env.BASE_URL}logo-ficohsa.png`} alt="Ficohsa Seguros" className="login-logo" />
        <h1 id="titulo-login">Portal de Intermediarios</h1>
        {expirada && paso.tipo === 'ingreso' && <Alerta tipo="advertencia">Tu sesión venció por inactividad. Ingresa de nuevo.</Alerta>}
        {paso.tipo === 'ingreso'
          ? <FormIngreso alExito={recargar} alCambio={usuario => setPaso({ tipo: 'cambio', usuario })} />
          : <FormCambio usuario={paso.usuario} alExito={recargar} alCancelar={() => setPaso({ tipo: 'ingreso' })} />}
        <footer className="login-firma">
          <span>Desarrollado por</span>
          <img src={`${import.meta.env.BASE_URL}logo-canales-digitales.svg`} alt="Canales Digitales — Seguros Regional" width={132} height={28} />
        </footer>
      </section>
    </main>
  )
}

function useMayusculas() {
  const [activas, setActivas] = useState(false)
  return { activas, alTeclear: (e: React.KeyboardEvent) => setActivas(e.getModifierState('CapsLock')) }
}

function BotonVer({ visible, alternar }: { visible: boolean; alternar: () => void }) {
  return <Boton type="button" variante="texto" onClick={alternar} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{visible ? 'Ocultar' : 'Ver'}</Boton>
}

function FormIngreso({ alExito, alCambio }: { alExito: () => Promise<void>; alCambio: (u: string) => void }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ayuda, setAyuda] = useState(false)
  const may = useMayusculas()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCargando(true)
    setError(null)
    const r = await iniciarSesion(usuario.trim(), clave)
    setCargando(false)
    if (r.estado === 'Exitoso') return alExito()
    if (r.estado === 'CambioClaveRequerido') return alCambio(r.usuario)
    if (r.estado === 'CredencialesInvalidas') {
      setAyuda(r.mostrarAyuda)
      setError('Usuario o contraseña incorrectos.')
    } else {
      setError('No pudimos iniciar sesión. Intenta de nuevo en unos minutos.')
    }
    setClave('')
  }

  return (
    <form onSubmit={enviar} noValidate>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {ayuda && <Alerta tipo="info">Varios intentos fallidos bloquean el usuario. Si olvidaste tu contraseña, contacta a soporte.</Alerta>}
      <Campo etiqueta="Usuario" value={usuario} onChange={e => setUsuario(e.target.value)} autoComplete="username" autoFocus required />
      <Campo
        etiqueta="Contraseña"
        type={ver ? 'text' : 'password'}
        value={clave}
        onChange={e => setClave(e.target.value)}
        onKeyUp={may.alTeclear}
        autoComplete="current-password"
        required
        extremo={<BotonVer visible={ver} alternar={() => setVer(v => !v)} />}
        ayuda={may.activas ? 'Bloq Mayús está activado.' : undefined}
      />
      <Boton type="submit" bloque cargando={cargando} disabled={!usuario || !clave}>Ingresar</Boton>
    </form>
  )
}

const reglas = [
  { texto: 'Al menos 8 caracteres', ok: (c: string) => c.length >= 8 },
  { texto: 'Una mayúscula', ok: (c: string) => /[A-ZÁÉÍÓÚÑ]/.test(c) },
  { texto: 'Una minúscula', ok: (c: string) => /[a-záéíóúñ]/.test(c) },
  { texto: 'Un número', ok: (c: string) => /\d/.test(c) },
]

function FormCambio({ usuario, alExito, alCancelar }: { usuario: string; alExito: () => Promise<void>; alCancelar: () => void }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repite, setRepite] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cumple = reglas.every(r => r.ok(nueva)) && nueva !== actual && nueva === repite && actual.length > 0

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCargando(true)
    setError(null)
    const r = await cambiarClave(usuario, actual, nueva)
    if (r.estado === 'Exitoso') {
      // Se ingresa de una vez con la clave nueva.
      const login = await iniciarSesion(usuario, nueva)
      setCargando(false)
      if (login.estado === 'Exitoso') return alExito()
      return alCancelar()
    }
    setCargando(false)
    if (r.estado === 'ClaveNoValida') setError(r.errores.join(' '))
    else if (r.estado === 'CredencialesInvalidas') setError('La contraseña actual no es correcta.')
    else setError('No pudimos cambiar la contraseña. Intenta de nuevo.')
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Alerta tipo="info">Debes cambiar tu contraseña para continuar.</Alerta>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <Campo etiqueta="Contraseña actual" type="password" value={actual} onChange={e => setActual(e.target.value)} autoComplete="current-password" autoFocus />
      <Campo etiqueta="Contraseña nueva" type="password" value={nueva} onChange={e => setNueva(e.target.value)} autoComplete="new-password" />
      <ul className="reglas" aria-label="Requisitos de la contraseña">
        {reglas.map(r => <li key={r.texto} className={r.ok(nueva) ? 'cumple' : ''}>{r.ok(nueva) ? '✓' : '○'} {r.texto}</li>)}
      </ul>
      <Campo
        etiqueta="Repite la contraseña nueva"
        type="password"
        value={repite}
        onChange={e => setRepite(e.target.value)}
        autoComplete="new-password"
        error={repite && nueva !== repite ? 'No coincide.' : undefined}
      />
      <Boton type="submit" bloque cargando={cargando} disabled={!cumple}>Cambiar contraseña</Boton>
      <Boton type="button" variante="texto" bloque onClick={alCancelar}>Volver</Boton>
    </form>
  )
}
