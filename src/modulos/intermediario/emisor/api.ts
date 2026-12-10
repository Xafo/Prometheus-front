import { api } from '../../../compartido/api/cliente'
import type { FormaPago, Opcion, Prima } from '../cotizaciones/cotizador/tipos'

export type TipoDocumento = 'identidad' | 'rtn' | 'extranjero'
export type Cliente = { nombre: string; identidad: string; tipo: string; estado: string }
export type ClienteConFicha = { cliente: Cliente; ficha: string; aviso?: string }
export type Busqueda = Partial<ClienteConFicha> & { estado: string; mensaje: string }
export type Poliza = { numero: string; certificado: number; producto: string; plan: string; moneda: string; expediente: string; colectiva?: boolean; gestion?: number }
export type Plan = { idEmiWeb: number; producto: string; descProducto: string; descPlan: string }
export type Cobro = { numero: number; direccion: string }
export type Beneficiario = Opcion & { monto: number }
export type Beneficiarios = { opciones: Opcion[]; guardado: Beneficiario | null }
export type Tarifa = { formaPago: string; prima: Prima | null }
export type Emision = { numero: string; certificado: number; operacion: number | null; gestionCerrada?: boolean; mensaje?: string }
export type { FormaPago, Opcion }

export function emisor<T>(ruta: string, opciones: { ficha?: string; expediente?: string; cuerpo?: unknown; metodo?: string } = {}) {
  const { ficha, expediente, ...peticion } = opciones
  return api<T>('/intermediario/emisor' + ruta, {
    ...peticion,
    encabezados: {
      ...(ficha ? { 'X-Cliente-Emision': ficha } : {}),
      ...(expediente ? { 'X-Expediente-Emision': expediente } : {}),
    },
  })
}
