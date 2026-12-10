import { api, apiArchivo, type ArchivoDescargado } from '../../../../compartido/api/cliente'
import { aConsultaApi } from './filtros'
import type { Cotizacion, FiltrosBandeja, OpcionesFiltro, PaginaCotizaciones } from './tipos'

const BASE = '/intermediario/cotizaciones'

export const listarCotizaciones = (f: FiltrosBandeja) => api<PaginaCotizaciones>(`${BASE}/bandeja?${aConsultaApi(f)}`)
export const obtenerCotizacion = (idepol: number) => api<Cotizacion>(`${BASE}/bandeja/${idepol}`)
export const obtenerOpciones = (desde: string, hasta: string) =>
  api<OpcionesFiltro>(`${BASE}/bandeja/opciones?${new URLSearchParams({ desde, hasta })}`)
export const exportarExcel = (f: FiltrosBandeja): Promise<ArchivoDescargado> =>
  apiArchivo(`${BASE}/bandeja/exportar?${aConsultaApi(f, { sinPaginar: true })}`)
export const descargarPdf = (idepol: number): Promise<ArchivoDescargado> =>
  apiArchivo(`${BASE}/cotizaciones/${idepol}/pdf`, { metodo: 'POST' })
export const enviarPorCorreo = (idepol: number, correo: string) =>
  api<{ enviado: boolean }>(`${BASE}/cotizaciones/${idepol}/correo`, { cuerpo: { correo } })
