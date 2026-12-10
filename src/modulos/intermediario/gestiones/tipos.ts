/** Estado actual de una gestión del BPM (BPM_GESTION_HEADER). */
export type EstadoGestion = {
  gestion: number
  solicitud: number
  codProceso: number
  proceso: string
  tipoGestion: string
  descripcion: string
  codEtapa: number
  etapa: string
  etapaDescripcion: string
  estadoEtapa: string
  estado: string
  avance: number
  fechaRegistro: string | null
  fechaAsignacion: string | null
  fechaFin: string | null
}

/** Un paso del recorrido (BPM_GESTION_DETALLE). */
export type MovimientoGestion = {
  correlativo: number
  codEtapa: number
  etapa: string
  etapaDescripcion: string
  estadoEtapa: string
  fechaAsignacion: string | null
  fechaFin: string | null
}

export type DetalleGestion = { gestion: EstadoGestion; historial: MovimientoGestion[] }
