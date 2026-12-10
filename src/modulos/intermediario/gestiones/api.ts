import { api } from '../../../compartido/api/cliente'
import type { DetalleGestion, EstadoGestion } from './tipos'

const BASE = '/intermediario/gestiones'

/** Por N.º de gestión o de solicitud (como el legado, sin filtro por usuario: el intermediario no figura en el BPM). */
export const buscarGestiones = (numero: string) => api<EstadoGestion[]>(`${BASE}?${new URLSearchParams({ numero })}`)
export const obtenerGestion = (gestion: number) => api<DetalleGestion>(`${BASE}/${gestion}`)
