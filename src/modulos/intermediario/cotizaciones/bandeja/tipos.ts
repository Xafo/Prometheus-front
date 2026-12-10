export type Cotizacion = {
  idepol: number
  fechaIngreso: string | null
  codProd: string
  codPlan: string
  revPlan: string
  plan: string
  cliente: string
  documento: string
  moneda: string
  codMoneda: string
  primaNeta: number
  gastosEmision: number
  recargos: number
  impuesto: number
  primaTotal: number
  etapa: string
  gestion: number
  agente: string
  codInter: string
  sucursal: string
  puntoServicio: string
  descPuntoServicio: string
  telefono: string
  celular: string
  email: string
  direccion: string
  usuarioCreador: string
  usuarioMod: string
  fechaMod: string | null
  area: string
}

export type PaginaCotizaciones = { elementos: Cotizacion[]; total: number; pagina: number; tamano: number }

export type OpcionesFiltro = {
  planes: { codProd: string; codPlan: string; plan: string }[]
  puntosServicio: { codigo: string; descripcion: string }[]
}

export type CampoOrden = 'fechaIngreso' | 'idepol' | 'cliente' | 'primaTotal' | 'plan'
export type Preset = 'hoy' | '7' | '30' | 'mes' | 'personalizado'

export type FiltrosBandeja = {
  preset: Preset
  desde: string // yyyy-MM-dd
  hasta: string
  /** "codProd|codPlan" o '' */
  plan: string
  puntoServicio: string
  texto: string
  pagina: number
  tamano: number
  orden: CampoOrden
  desc: boolean
}
