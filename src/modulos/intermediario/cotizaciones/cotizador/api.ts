import { api } from '../../../../compartido/api/cliente'
import type {
  Certificado, ClienteVerificado, Cobertura, DetalleCotizador, Equipo, FormaPago, FormularioDatos, ItemInventario, NuevaUbicacion, NuevoEquipo,
  NuevoItemInventario, Opcion, PlanCotizable, Prima, SolicitudCotizacion, Ubicacion,
} from './tipos'

const B = '/intermediario/cotizaciones/cotizador'
const q = (o: Record<string, string>) => new URLSearchParams(o).toString()
const C = (idepol: number) => `${B}/cotizaciones/${idepol}`
const R = (idepol: number, cert: number) => `${C(idepol)}/certificados/${cert}`

// Catálogos
export const obtenerAreas = () => api<Opcion[]>(`${B}/catalogos/areas`)
export const obtenerPlanes = (area: string) => api<PlanCotizable[]>(`${B}/catalogos/planes?${q({ area })}`)
export const obtenerMonedas = (producto: string) => api<Opcion[]>(`${B}/catalogos/monedas?${q({ producto })}`)
export const obtenerSucursales = () => api<Opcion[]>(`${B}/catalogos/sucursales`)
export const obtenerPuntosServicio = () => api<Opcion[]>(`${B}/catalogos/puntos-servicio`)
export const planVigente = (plan: string) => api<{ vigente: boolean; existe: boolean }>(`${B}/catalogos/plan-vigente?${q({ plan })}`)
export const obtenerDepartamentos = (pais: string) => api<Opcion[]>(`${B}/catalogos/departamentos?${q({ pais })}`)
export const obtenerCiudades = (pais: string, departamento: string) => api<Opcion[]>(`${B}/catalogos/ciudades?${q({ pais, departamento })}`)
export const obtenerMunicipios = (pais: string, departamento: string, ciudad: string) =>
  api<Opcion[]>(`${B}/catalogos/municipios?${q({ pais, departamento, ciudad })}`)
export const obtenerZonas = (pais: string, departamento: string, ciudad: string, municipio: string) =>
  api<Opcion[]>(`${B}/catalogos/zonas?${q({ pais, departamento, ciudad, municipio })}`)
export const obtenerZonasSismicas = (pais: string, departamento: string, ciudad: string) =>
  api<Opcion[]>(`${B}/catalogos/zonas-sismicas?${q({ pais, departamento, ciudad })}`)
export const obtenerTiposInventario = (plan: string) => api<Opcion[]>(`${B}/catalogos/tipos-inventario?${q({ plan })}`)
export const obtenerTiposEquipo = () => api<Opcion[]>(`${B}/catalogos/tipos-equipo`)

// Cliente y cotización
export const buscarCliente = (identidad: string) => api<ClienteVerificado>(`${B}/clientes/${encodeURIComponent(identidad)}`)
export const crearCotizacion = (s: SolicitudCotizacion) => api<{ idepol: number }>(`${B}/cotizaciones`, { cuerpo: s })
export const obtenerDetalle = (idepol: number) => api<DetalleCotizador>(C(idepol))
export const obtenerPrima = (idepol: number) => api<Prima>(`${C(idepol)}/prima`)
export const agregarCertificado = (idepol: number) => api<Certificado>(`${C(idepol)}/certificados`, { cuerpo: {}, metodo: 'POST' })
export const obtenerFormasPago = (idepol: number) => api<FormaPago[]>(`${C(idepol)}/formas-pago`)
export const tarificar = (idepol: number, formaPago: string) => api<Prima>(`${C(idepol)}/tarificar`, { cuerpo: { formaPago } })
export const obtenerCoberturas = (idepol: number, cert: number) => api<Cobertura[]>(`${R(idepol, cert)}/coberturas`)

// Datos particulares
export const obtenerDatos = (idepol: number, certificado?: number) =>
  api<FormularioDatos>(`${C(idepol)}/datos-particulares${certificado ? `?${q({ certificado: String(certificado) })}` : ''}`)
export const obtenerListaDato = (idepol: number, campo: string, valores: Record<string, string>) =>
  api<Opcion[]>(`${C(idepol)}/datos-particulares/listas/${campo}`, { cuerpo: { valores } })
/** Varias listas en una sola solicitud (las dependientes de un campo que cambió). */
export const obtenerListasDato = (idepol: number, campos: string[], valores: Record<string, string>) =>
  api<Record<string, Opcion[]>>(`${C(idepol)}/datos-particulares/listas`, { cuerpo: { campos, valores } })
export const guardarDatos = (idepol: number, cert: number, valores: Record<string, string>) =>
  api<FormularioDatos>(`${R(idepol, cert)}/datos-particulares`, { metodo: 'PUT', cuerpo: { valores } })

// Riesgo
export const listarUbicaciones = (i: number, c: number) => api<Ubicacion[]>(`${R(i, c)}/ubicaciones`)
export const agregarUbicacion = (i: number, c: number, u: NuevaUbicacion) => api<Ubicacion[]>(`${R(i, c)}/ubicaciones`, { cuerpo: u })
export const borrarUbicaciones = (i: number, c: number) => api<Ubicacion[]>(`${R(i, c)}/ubicaciones`, { metodo: 'DELETE' })
export const listarInventario = (i: number, c: number) => api<ItemInventario[]>(`${R(i, c)}/inventario`)
export const agregarInventario = (i: number, c: number, x: NuevoItemInventario) => api<ItemInventario[]>(`${R(i, c)}/inventario`, { cuerpo: x })
export const borrarInventario = (i: number, c: number, id: number) => api<ItemInventario[]>(`${R(i, c)}/inventario/${id}`, { metodo: 'DELETE' })
export const listarEquipos = (i: number, c: number) => api<Equipo[]>(`${R(i, c)}/equipos`)
export const agregarEquipo = (i: number, c: number, x: NuevoEquipo) => api<Equipo[]>(`${R(i, c)}/equipos`, { cuerpo: x })
export const borrarEquipo = (i: number, c: number, id: number) => api<Equipo[]>(`${R(i, c)}/equipos/${id}`, { metodo: 'DELETE' })
