import { tonoEstado } from './formato'
import type { EstadoGestion, MovimientoGestion } from './tipos'

/** Resumen de una gestión en tres fases; «detenida» reemplaza a «finalizada» cuando se rechazó, anuló o canceló. */
export type FaseGestion = 'recibida' | 'en-tramite' | 'finalizada' | 'detenida'

/**
 * Las etapas del BPM no son una secuencia (el porcentaje no sirve): la fase sale del estado de la gestión, de su fecha de
 * fin y de cuántos movimientos lleva. Sin recorrido, una gestión abierta se considera en trámite.
 */
export function faseGestion(g: Pick<EstadoGestion, 'estado' | 'fechaFin'>, historial?: MovimientoGestion[]): FaseGestion {
  const tono = tonoEstado(g.estado)
  if (tono === 'error') return 'detenida'
  if (g.fechaFin || tono === 'exito') return 'finalizada'
  if (historial && historial.length === 1 && !historial[0].fechaFin) return 'recibida'
  return 'en-tramite'
}

/** Movimientos consecutivos en la misma etapa, unidos en un solo paso del recorrido. */
export type BloqueRecorrido = {
  codEtapa: number
  etapa: string
  etapaDescripcion: string
  estadoEtapa: string
  inicio: string | null
  /** null si el último movimiento del bloque sigue abierto. */
  fin: string | null
  movimientos: number
  /** 1 la primera vez que pasa por la etapa, 2 la segunda… */
  vuelta: number
  /** El último bloque, mientras siga abierto. */
  actual: boolean
}

export function agruparRecorrido(historial: MovimientoGestion[]): BloqueRecorrido[] {
  const bloques: BloqueRecorrido[] = []
  const veces = new Map<number, number>()
  for (const m of historial) {
    const ultimo = bloques[bloques.length - 1]
    if (ultimo && ultimo.codEtapa === m.codEtapa) {
      ultimo.fin = m.fechaFin
      ultimo.estadoEtapa = m.estadoEtapa
      ultimo.etapaDescripcion = m.etapaDescripcion || ultimo.etapaDescripcion
      ultimo.movimientos += 1
      continue
    }
    const vuelta = (veces.get(m.codEtapa) ?? 0) + 1
    veces.set(m.codEtapa, vuelta)
    bloques.push({
      codEtapa: m.codEtapa, etapa: m.etapa, etapaDescripcion: m.etapaDescripcion, estadoEtapa: m.estadoEtapa,
      inicio: m.fechaAsignacion, fin: m.fechaFin, movimientos: 1, vuelta, actual: false,
    })
  }
  const ultimo = bloques[bloques.length - 1]
  if (ultimo && !ultimo.fin) ultimo.actual = true
  return bloques
}

const MS_DIA = 24 * 60 * 60 * 1000

/** Días enteros entre dos fechas ISO; sin «hasta» se usa «ahora». 0 si falta «desde» o alguna fecha no es válida. */
export function diasEntre(desde: string | null, hasta?: string | null, ahora: Date = new Date()): number {
  if (!desde) return 0
  const a = new Date(desde).getTime()
  const b = hasta ? new Date(hasta).getTime() : ahora.getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.max(0, Math.floor((b - a) / MS_DIA))
}

export type EstadoHito = 'hecho' | 'actual' | 'pendiente'
export type Hito = { clave: string; nombre: string; estado: EstadoHito }
export type PistaEmision = {
  hitos: Hito[]
  /** Etapa lateral (Cliente, Cobranzas, Retención…) en la que está detenida la gestión; null si va por un hito. */
  lateral: { codEtapa: number; etapa: string } | null
}

/** Proceso 2 del BPM (emisión de pólizas): el único con etapas en secuencia. */
export const PROCESO_EMISION = 2

const HITOS_EMISION: { clave: string; nombre: string; etapas: number[] }[] = [
  { clave: 'recepcion', nombre: 'Recepción', etapas: [12] },
  { clave: 'comercial', nombre: 'Comercial', etapas: [13] },
  { clave: 'analisis', nombre: 'Análisis', etapas: [15, 17, 18] },
  { clave: 'suscripcion', nombre: 'Suscripción', etapas: [19, 222] },
  { clave: 'impresion', nombre: 'Impresión', etapas: [20] },
  { clave: 'distribucion', nombre: 'Distribución', etapas: [21] },
  { clave: 'entregada', nombre: 'Entregada', etapas: [22] },
]

const indiceHito = (codEtapa: number) => HITOS_EMISION.findIndex(h => h.etapas.includes(codEtapa))

/**
 * Hitos de una emisión (solo proceso 2). Si la etapa actual es lateral, el último hito alcanzado queda «actual» y la etapa
 * lateral se informa aparte. Con «terminada», el hito actual cuenta como hecho.
 */
export function hitosEmision(historial: MovimientoGestion[], codEtapaActual: number, terminada = false): PistaEmision {
  let actual = indiceHito(codEtapaActual)
  let lateral: PistaEmision['lateral'] = null
  if (actual < 0) {
    for (let i = historial.length - 1; i >= 0 && actual < 0; i--) actual = indiceHito(historial[i].codEtapa)
    const mov = [...historial].reverse().find(m => m.codEtapa === codEtapaActual)
    lateral = { codEtapa: codEtapaActual, etapa: mov?.etapa ?? '' }
  }
  const hitos = HITOS_EMISION.map<Hito>((h, i) => ({
    clave: h.clave, nombre: h.nombre,
    estado: i < actual ? 'hecho' : i === actual ? (terminada ? 'hecho' : 'actual') : 'pendiente',
  }))
  return { hitos, lateral }
}
