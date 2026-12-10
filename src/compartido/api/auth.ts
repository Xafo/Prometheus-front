import { api, ErrorApi } from './cliente'
import { cifrar, importarLlave } from './rsa'

export type DatosSesion = {
  usuario: string
  nombre: string
  codIntermediario: string
  nombreIntermediario: string
  ultimaConexion: string | null
  minutosExpiracion: number
  /** Permisos propios del portal (no del menú de Oracle), p. ej. «cotizador-publico.administrar». */
  permisos?: string[]
}

export type OpcionMenu = { id: number; descripcion: string; padre: number; url: string | null; icono: string | null }

export type ResultadoLogin =
  | { estado: 'Exitoso' }
  | { estado: 'CambioClaveRequerido'; usuario: string }
  | { estado: 'CredencialesInvalidas'; mostrarAyuda: boolean }
  | { estado: 'Error' }

type LlavePublica = { rsaObligatorio: boolean; llavePublica: string | null }

/** Con RSA obligatorio (producción) cifra los campos; en DEV/QA (HTTP) viajan en claro. */
async function protegerCampos(...campos: string[]): Promise<string[]> {
  const info = await api<LlavePublica>('/auth/llave-publica', { ignorar401: true })
  if (!info.rsaObligatorio || !info.llavePublica) return campos
  const llave = await importarLlave(info.llavePublica)
  return Promise.all(campos.map(c => cifrar(llave, c)))
}

export async function iniciarSesion(usuario: string, clave: string): Promise<ResultadoLogin> {
  const [u, c] = await protegerCampos(usuario, clave)
  try {
    return await api<ResultadoLogin>('/auth/login', { cuerpo: { usuario: u, clave: c }, ignorar401: true })
  } catch (e) {
    if (e instanceof ErrorApi && e.estado === 401) return e.cuerpo as ResultadoLogin
    if (e instanceof ErrorApi && e.estado === 429) return { estado: 'Error' }
    return { estado: 'Error' }
  }
}

export type ResultadoCambio = { estado: 'Exitoso' } | { estado: 'ClaveNoValida'; errores: string[] } | { estado: 'CredencialesInvalidas' } | { estado: 'Error' }

export async function cambiarClave(usuario: string, claveActual: string, claveNueva: string): Promise<ResultadoCambio> {
  const [u, a, n] = await protegerCampos(usuario, claveActual, claveNueva)
  try {
    return await api<ResultadoCambio>('/auth/cambiar-clave', { cuerpo: { usuario: u, claveActual: a, claveNueva: n }, ignorar401: true })
  } catch (e) {
    if (e instanceof ErrorApi && (e.estado === 400 || e.estado === 401)) return e.cuerpo as ResultadoCambio
    return { estado: 'Error' }
  }
}

export const cerrarSesion = () => api<void>('/auth/logout', { metodo: 'POST', ignorar401: true })
export const obtenerSesion = () => api<DatosSesion>('/sesion', { ignorar401: true })
export const obtenerMenu = () => api<OpcionMenu[]>('/menu')

export type IntermediarioAsignado = { codigo: string; nombre: string }
export type Intermediarios = { actual: string; opciones: IntermediarioAsignado[] }

/** Intermediarios (corredores) asignados al usuario y el que está activo en la sesión. */
export const obtenerIntermediarios = () => api<Intermediarios>('/sesion/intermediarios')
/** Cambia el intermediario activo; el servidor solo acepta uno de los asignados. */
export const elegirIntermediario = (codigo: string) => api<IntermediarioAsignado>('/sesion/intermediario', { cuerpo: { codigo } })
