import { api } from '../../compartido/api/cliente'
import type { Formulario, PlanPublico, ResultadoCotizacion, Valores } from './tipos'

const B = '/publico/cotizador'

// Sin sesión: un 401 aquí no significa «sesión vencida».
export const obtenerPlanes = () => api<PlanPublico[]>(`${B}/planes`, { ignorar401: true })
export const obtenerFormulario = (plan: string) => api<Formulario>(`${B}/planes/${encodeURIComponent(plan)}/formulario`, { ignorar401: true })
export const cotizar = (plan: string, valores: Valores) => api<ResultadoCotizacion>(`${B}/cotizar`, { cuerpo: { plan, valores }, ignorar401: true })
