import { api } from '../../../compartido/api/cliente'
import type { Formulario, Valores } from '../tipos'
import type { Agrupador, CampoDef, Catalogo, DatosPlan, ListaValores, PaquetePlan, Plan, PlanCampo, PlanResumen, Simulacion, TarifaPaso, TarifaVersion } from './tipos'

const B = '/cotizador-publico/admin'
const p = (codigo: string) => `${B}/planes/${encodeURIComponent(codigo)}`

export const obtenerCatalogo = () => api<Catalogo>(`${B}/catalogo`)
export const crearCampo = (c: Omit<CampoDef, 'activo'>) => api<CampoDef>(`${B}/campos`, { cuerpo: c })
export const crearLista = (l: Pick<ListaValores, 'codigo' | 'nombre'> & { items: { codigo: string; etiqueta: string }[] }) => api<ListaValores>(`${B}/listas`, { cuerpo: l })
export const crearAgrupador = (a: Agrupador) => api<Agrupador>(`${B}/agrupadores`, { cuerpo: a })

export const obtenerPlanes = () => api<PlanResumen[]>(`${B}/planes`)
export const obtenerPlan = (codigo: string) => api<Plan>(p(codigo))
export const crearPlan = (d: DatosPlan) => api<Plan>(`${B}/planes`, { cuerpo: d })
export const actualizarPlan = (codigo: string, d: DatosPlan) => api<Plan>(p(codigo), { metodo: 'PUT', cuerpo: d })
export const actualizarCampos = (codigo: string, campos: PlanCampo[]) => api<Plan>(`${p(codigo)}/campos`, { metodo: 'PUT', cuerpo: campos })
/** Formulario del plan aunque esté inactivo (para el simulador). */
export const obtenerFormularioAdmin = (codigo: string) => api<Formulario>(`${p(codigo)}/formulario`)

/** Nuevo borrador: copia de la versión `desde` o, sin ella, de la publicada más reciente. */
export const crearBorrador = (codigo: string, desde?: number) => api<TarifaVersion>(`${p(codigo)}/tarifas${desde ? `?desde=${desde}` : ''}`, { metodo: 'POST' })
export const guardarPasos = (codigo: string, numero: number, pasos: TarifaPaso[]) => api<TarifaVersion>(`${p(codigo)}/tarifas/${numero}/pasos`, { metodo: 'PUT', cuerpo: pasos })
export const descartarBorrador = (codigo: string, numero: number) => api<null>(`${p(codigo)}/tarifas/${numero}`, { metodo: 'DELETE' })
export const simular = (codigo: string, numero: number, valores: Valores) => api<Simulacion>(`${p(codigo)}/tarifas/${numero}/simular`, { cuerpo: { valores } })
export const publicar = (codigo: string, numero: number, vigenciaDesde: string | null, vigenciaHasta: string | null) =>
  api<TarifaVersion>(`${p(codigo)}/tarifas/${numero}/publicar`, { cuerpo: { vigenciaDesde, vigenciaHasta } })

export const exportarPlan = (codigo: string) => api<PaquetePlan>(`${p(codigo)}/exportar`)
export const importarPlan = (paquete: PaquetePlan, reemplazar: boolean) => api<Plan>(`${B}/planes/importar?reemplazar=${reemplazar}`, { cuerpo: paquete })
