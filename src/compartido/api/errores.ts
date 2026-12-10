import { ErrorApi } from './cliente'

export type ErroresCampo = Record<string, string>

/** Error listo para mostrar (D-20): qué pasó, qué hacer, y la referencia que soporte busca en el log. */
export type ErrorLegible = {
  mensaje: string
  /** Qué puede hacer el usuario; vacío si el mensaje ya lo dice. */
  sugerencia: string
  referencia: string | null
  codigo: string | null
  /** true = vale la pena ofrecer "Reintentar" (red, Oracle sin responder, error interno). */
  reintentable: boolean
  campos: ErroresCampo
}

/** Lo que un componente guarda en su estado de error: un texto propio o un ErrorLegible ('' = sin error). */
export type ErrorMostrable = string | ErrorLegible

type Cuerpo = { title?: string; errors?: Record<string, string[]>; referencia?: string; codigo?: string; oracle?: string }

/**
 * Red caída, servidor o Oracle sin responder, permisos o cualquier falla que no sea de datos (pedido de QA):
 * un solo mensaje claro con el código de error, en vez de «hubo un error».
 */
export const MENSAJE_CONEXION = 'Error de conexión, valide su internet e intente de nuevo.'
const codigoError = (estado: number) => `Código de error: ${estado}.`

/** Convierte cualquier excepción de una llamada a la API en un ErrorLegible. */
export function leerError(e: unknown, porDefecto = 'No pudimos completar la operación.'): ErrorLegible {
  const base: ErrorLegible = { mensaje: porDefecto, sugerencia: '', referencia: null, codigo: null, reintentable: false, campos: {} }
  if (!(e instanceof ErrorApi)) {
    // fetch lanza TypeError cuando no hay red o el servidor no responde.
    // fetch lanza TypeError cuando no hay red o el servidor no responde; cualquier otra excepción tampoco es de datos.
    return { ...base, mensaje: MENSAJE_CONEXION, sugerencia: codigoError(500), codigo: e instanceof TypeError ? 'SIN_CONEXION' : 'ERROR_CONEXION', reintentable: true }
  }
  const c = (typeof e.cuerpo === 'object' && e.cuerpo ? e.cuerpo : {}) as Cuerpo
  const campos: ErroresCampo = {}
  for (const [k, v] of Object.entries(c.errors ?? {})) campos[k] = v[0] ?? ''
  const r: ErrorLegible = { ...base, referencia: c.referencia ?? null, codigo: c.codigo ?? null, campos }
  // Los títulos genéricos de ASP.NET no dicen nada; el servidor ya limpia el texto de Oracle (sin ORA- ni backtrace).
  const titulo = c.title && !/^(One or more|An error occurred|Bad Request|Not Found)/i.test(c.title) && !/Exception|^ORA-\d{5}:/i.test(c.title) ? c.title : ''
  const conexion = { ...r, mensaje: MENSAJE_CONEXION, sugerencia: codigoError(e.estado), reintentable: true }

  switch (true) {
    case e.estado === 401:
      return { ...r, mensaje: 'Tu sesión venció.', sugerencia: 'Vuelve a iniciar sesión; lo que ya guardaste no se pierde.', codigo: r.codigo ?? 'SESION_VENCIDA' }
    case e.estado === 403:
      return { ...r, mensaje: 'No tienes permiso para esta acción.', sugerencia: 'Si crees que es un error, consulta con tu ejecutivo.' }
    case e.estado === 404:
      return { ...r, mensaje: titulo || 'No encontramos la información solicitada.', sugerencia: 'Puede que ya no exista o que no te pertenezca.' }
    case e.estado === 429:
      return { ...r, mensaje: 'Demasiadas solicitudes seguidas.', sugerencia: 'Espera un minuto e intenta de nuevo.', reintentable: true }
    case e.estado === 400 && Object.keys(campos).length > 0: {
      // Se muestra qué dice cada validación, no solo cuántas fallaron.
      const textos = [...new Set(Object.values(campos).filter(Boolean))]
      if (textos.length === 1) return { ...r, mensaje: textos[0], sugerencia: 'Revisa el campo marcado en rojo.' }
      return { ...r, mensaje: `Hay ${textos.length || Object.keys(campos).length} datos por corregir: ${textos.join(' · ')}`, sugerencia: 'Revisa los campos marcados en rojo.' }
    }
    case e.estado >= 400 && e.estado < 500:
      // 422: regla de negocio o error de Oracle con su texto. El código ORA ayuda a soporte.
      return { ...r, mensaje: titulo || porDefecto, sugerencia: c.oracle ? `Código ${c.oracle}. Si se repite, avisa a soporte con la referencia.` : '' }
    case c.codigo === 'ERROR_ORACLE' && !!titulo:
      return { ...r, mensaje: titulo, sugerencia: 'Si se repite, avisa a soporte con la referencia.', reintentable: true }
    default:
      // 5xx sin detalle de datos: red, servidor u Oracle sin responder, permisos.
      return conexion
  }
}

/** Texto plano de un ErrorMostrable (para toasts y lectores de pantalla). */
export const textoError = (e: ErrorMostrable) => (typeof e === 'string' ? e : [e.mensaje, e.sugerencia].filter(Boolean).join(' '))
