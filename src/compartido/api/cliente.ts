/** Cliente HTTP del portal. Misma-origen: la cookie HttpOnly viaja sola; no se guarda ningún token en JS. */

const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '')

export class ErrorApi extends Error {
  constructor(public estado: number, public cuerpo: unknown) {
    super(`HTTP ${estado}`)
  }
}

let alExpirarSesion: (() => void) | null = null
let ultimaActividad = Date.now()

export const registrarAlExpirarSesion = (f: (() => void) | null) => { alExpirarSesion = f }
/** Marca de la última petición correcta; el aviso de vencimiento se calcula desde aquí. */
export const obtenerUltimaActividad = () => ultimaActividad

export type ArchivoDescargado = { blob: Blob; nombre: string }

/** Igual que api() pero para respuestas binarias (PDF, Excel). */
export async function apiArchivo(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<ArchivoDescargado> {
  const metodo = opciones.metodo ?? 'GET'
  const r = await fetch(`${BASE}/api${ruta}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: { ...(opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}), 'X-Solicitud': '1' },
    body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
  })
  if (r.status === 401) alExpirarSesion?.()
  if (!r.ok) {
    const t = await r.text()
    throw new ErrorApi(r.status, t ? safeJson(t) : null)
  }
  ultimaActividad = Date.now()
  const cd = r.headers.get('Content-Disposition') ?? ''
  const nombre = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd)?.[1] ?? 'archivo'
  return { blob: await r.blob(), nombre: decodeURIComponent(nombre) }
}

export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown; ignorar401?: boolean; encabezados?: Record<string, string> } = {}): Promise<T> {
  const metodo = opciones.metodo ?? (opciones.cuerpo !== undefined ? 'POST' : 'GET')
  const r = await fetch(`${BASE}/api${ruta}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: {
      ...(opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...opciones.encabezados,
      'X-Solicitud': '1', // anti-CSRF: el servidor lo exige en peticiones que modifican estado
    },
    body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
  })
  if (r.status === 401 && !opciones.ignorar401) alExpirarSesion?.()
  const texto = await r.text()
  const cuerpo = texto ? safeJson(texto) : null
  if (!r.ok) throw new ErrorApi(r.status, cuerpo)
  // Las peticiones fuera de /auth pasan por la sesión legada y la renuevan.
  if (!ruta.startsWith('/auth')) ultimaActividad = Date.now()
  return cuerpo as T
}

function safeJson(t: string): unknown {
  try { return JSON.parse(t) } catch { return t }
}
