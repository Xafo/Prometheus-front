export type Moneda = 'L' | 'US'

export type PlanPublico = { codigo: string; nombre: string; descripcion: string | null; moneda: Moneda; agrupador: string | null }

export type TipoDatoCampo = 'TEXTO' | 'NUMERO' | 'FECHA' | 'LISTA' | 'BOOLEANO'

export type CampoFormulario = {
  codigo: string
  etiqueta: string
  tipoDato: TipoDatoCampo
  requerido: boolean
  orden: number
  valorMinimo: number | null
  valorMaximo: number | null
  opciones: { codigo: string; etiqueta: string }[] | null
}

export type Formulario = { plan: string; planNombre: string; moneda: Moneda; campos: CampoFormulario[] }

export type Linea = { orden: number; descripcion: string; monto: number }

export type Oferta = {
  plan: string; planNombre: string; version: number
  primaNeta: number; impuesto: number; gastos: number; total: number
  desglose: Linea[]
}

export type ValorMostrado = { campo: string; etiqueta: string; valor: string }

/** Cifra referencial: no se guarda en ninguna parte. */
export type ResultadoCotizacion = {
  moneda: Moneda
  fecha: string
  oferta: Oferta
  agrupador: string | null
  alternativas: Oferta[]
  datos: ValorMostrado[]
}

export type Contacto = { nombre: string; correo: string; telefono: string }
export type Valores = Record<string, string>
