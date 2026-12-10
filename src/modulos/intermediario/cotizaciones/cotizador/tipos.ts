import type { Cotizacion } from '../bandeja/tipos'

export type Opcion = { codigo: string; descripcion: string }

export type ReglasProducto = { ubicacion: boolean; inventario: boolean; equipo: boolean; maximoCertificados: number; permiteAgregarCertificados: boolean }

export type PlanCotizable = { clave: string; producto: string; plan: string; revision: string; moneda: string | null; descripcion: string; reglas: ReglasProducto }

export type ClienteVerificado = { codCli: string; nombre: string; telefono: string; celular: string; email: string; direccion: string; bloqueado: boolean; esGenerico: boolean }

export type SolicitudCotizacion = {
  plan: string; moneda: string; sucursal: string; puntoServicio: string
  identidad?: string; nombre: string; telefono?: string; celular?: string; email?: string; direccion?: string
}

export type ClavePlan = { producto: string; plan: string; revision: string; moneda: string | null }
export type Certificado = { numero: number }
export type Prima = {
  calculada: boolean; moneda: string; neta: number; gastos: number; recargos: number; impuesto: number; total: number
  /** Forma con que se calculó (PLAN-MOD) y cuotas reales de TARIFICA. */
  formaPago?: string; primeraCuota?: number; cuotasRestantes?: number; montoCuota?: number
}
export type DetalleCotizador = { cotizacion: Cotizacion; plan: ClavePlan; reglas: ReglasProducto; certificados: Certificado[]; prima: Prima }

export type FormaPago = { codigo: string; nombre: string; giros: number }
export type Cobertura = {
  certificado: number; codigo: string; descripcion: string; moneda: string; sumaAsegurada: number; tasa: number; prima: number
  porcDeducible: string; porcCoaseguro: string; deducible: number; deducibleMinimo: number; deducibleMaximo: number
}

export type TipoCampo = 'texto' | 'numero' | 'fecha' | 'lista'
export type CampoDato = { id: string; etiqueta: string; tipo: TipoCampo; longitud: number; decimales: number; dependientes: string[]; valor: string | null }
export type FormularioDatos = { certificado: number | null; existe: boolean; campos: CampoDato[]; listas?: Record<string, Opcion[]> | null }

export type Ubicacion = {
  id: number; pais: string; departamento: string; ciudad: string; municipio: string; zonaSismica: string; colonia: string; calle: string
  edificio: string; numero: string; apartamento: string; sector: string; manzana: string; lote: string; complemento: string; porcSumaAsegurada: number
}
export type NuevaUbicacion = {
  pais: string; departamento: string; ciudad?: string; municipio?: string; zonaSismica?: string; colonia?: string; calle?: string
  edificio?: string; numero?: string; apartamento?: string; sector?: string; manzana?: string; lote?: string; complemento?: string
  coordenadas?: { latitud: number; longitud: number }
}
export type ItemInventario = { id: number; tipo: string; nombre: string; descripcion: string; valor: number }
export type NuevoItemInventario = { grupo: string; descripcionGrupo: string; nombre: string; valor: number }
export type Equipo = { id: number; marca: string; modelo: string; anio: string; serie: string; sumaAsegurada: string; tipo: string }
export type NuevoEquipo = { marca: string; modelo: string; anio: string; serie: string; sumaAsegurada: number; tipo: string }

/** Código de Honduras en los catálogos geográficos del paquete. */
export const PAIS_HONDURAS = '340'
