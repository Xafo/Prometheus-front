/** Segundos que faltan para que venza la sesión legada, contando desde la última actividad. */
export function segundosRestantes(ultimaActividadMs: number, minutosExpiracion: number, ahoraMs: number): number {
  return Math.max(0, Math.ceil((ultimaActividadMs + minutosExpiracion * 60_000 - ahoraMs) / 1000))
}

/** Se avisa cuando faltan 2 minutos o menos (o la mitad del tiempo si la sesión dura poco). */
export function debeAvisar(restantes: number, minutosExpiracion: number): boolean {
  const umbral = Math.min(120, (minutosExpiracion * 60) / 2)
  return restantes <= umbral
}
