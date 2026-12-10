// Modelo del Mantenimiento Cotizador Público, igual al JSON de la API (D-23). Los enums llegan con su nombre en C#.
import type { Moneda } from '../tipos'

export type TipoDato = 'Texto' | 'Numero' | 'Fecha' | 'Lista' | 'Booleano'
export type TipoPaso = 'TablaTasas' | 'Condicion' | 'Recargo' | 'Rangos'
export type Operador = 'Igual' | 'Distinto' | 'Mayor' | 'Menor' | 'MayorIgual' | 'MenorIgual'
export type Accion = 'Sumar' | 'Restar' | 'Multiplicar' | 'Porcentaje'
export type AplicaSobre = 'PrimaNeta' | 'Subtotal' | 'Total'
export type EstadoTarifa = 'Borrador' | 'Publicada' | 'Historica'

export type CampoDef = { codigo: string; etiqueta: string; tipoDato: TipoDato; lista: string | null; valorMinimo: number | null; valorMaximo: number | null; activo: boolean }
export type ItemLista = { codigo: string; etiqueta: string; orden: number; activo: boolean }
export type ListaValores = { codigo: string; nombre: string; activo: boolean; items: ItemLista[] }
export type Agrupador = { codigo: string; nombre: string }
export type Catalogo = { campos: CampoDef[]; listas: ListaValores[]; agrupadores: Agrupador[] }

export type PlanCampo = { campo: string; orden: number; requerido: boolean; visible: boolean; usaTarificacion: boolean }

export type FilaTabla = { clave: string | null; rangoDesde: number | null; rangoHasta: number | null; tasa: number }
export type TarifaPaso = {
  orden: number
  tipoPaso: TipoPaso
  descripcion: string
  campoLookup: string | null
  campoBase: string | null
  operador: Operador | null
  valorComparacion: string | null
  accion: Accion | null
  monto: number | null
  aplicaSobre: AplicaSobre | null
  tabla: FilaTabla[]
}
export type TarifaVersion = {
  numero: number
  estado: EstadoTarifa
  vigenciaDesde: string | null
  vigenciaHasta: string | null
  creadaEn: string
  creadaPor: string | null
  publicadaEn: string | null
  publicadaPor: string | null
  pasos: TarifaPaso[]
}

export type Plan = {
  codigo: string; nombre: string; descripcion: string | null; activo: boolean
  agrupador: string | null; moneda: Moneda; campos: PlanCampo[]; tarifas: TarifaVersion[]
}
export type PlanResumen = {
  codigo: string; nombre: string; descripcion: string | null; activo: boolean; agrupador: string | null; moneda: Moneda
  versionVigente: number | null; borrador: number | null; versiones: number
}
export type DatosPlan = { codigo?: string; nombre: string; descripcion: string | null; activo: boolean; agrupador: string | null; moneda: Moneda }

export type Simulacion = { primaNeta: number; impuesto: number; gastos: number; total: number; desglose: { orden: number; descripcion: string; monto: number }[] }

/** Respaldo de un plan con lo que necesita del catálogo (exportar / importar). */
export type PaquetePlan = { plan: Plan; campos: CampoDef[]; listas: ListaValores[]; agrupador: Agrupador | null }

export const OPERADORES: { valor: Operador; texto: string }[] = [
  { valor: 'Igual', texto: 'es igual a' },
  { valor: 'Distinto', texto: 'es distinto de' },
  { valor: 'Mayor', texto: 'es mayor que' },
  { valor: 'Menor', texto: 'es menor que' },
  { valor: 'MayorIgual', texto: 'es mayor o igual a' },
  { valor: 'MenorIgual', texto: 'es menor o igual a' },
]
export const ACCIONES: { valor: Accion; texto: string }[] = [
  { valor: 'Sumar', texto: 'sumar un monto fijo de' },
  { valor: 'Restar', texto: 'restar un monto fijo de' },
  { valor: 'Porcentaje', texto: 'cobrar aparte un porcentaje de' },
  { valor: 'Multiplicar', texto: 'ajustar la prima neta multiplicándola por' },
]
export const BASES: { valor: AplicaSobre; texto: string }[] = [
  { valor: 'PrimaNeta', texto: 'la prima neta' },
  { valor: 'Total', texto: 'el total acumulado' },
]
export const TIPOS_DATO: { valor: TipoDato; texto: string }[] = [
  { valor: 'Texto', texto: 'Texto' },
  { valor: 'Numero', texto: 'Número' },
  { valor: 'Fecha', texto: 'Fecha' },
  { valor: 'Lista', texto: 'Lista de opciones' },
  { valor: 'Booleano', texto: 'Sí / No' },
]
export const ESTADOS: Record<EstadoTarifa, { texto: string; tono: 'exito' | 'advertencia' | 'neutra' }> = {
  Publicada: { texto: 'Publicada', tono: 'exito' },
  Borrador: { texto: 'Borrador', tono: 'advertencia' },
  Historica: { texto: 'Histórica', tono: 'neutra' },
}

/** «Número de chasis» → «NUMERO_DE_CHASIS»; «Fico +» → «FICO». El servidor vuelve a validar el formato. */
export function codigoDesde(texto: string): string {
  const c = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)
  return /^[0-9]/.test(c) ? `C_${c}`.slice(0, 40) : c
}
