/** «2026-12-03T09:05:00» → «03/12/2026 09:05». Vacío si no hay fecha. */
export function fechaHora(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`
}

/** Siglas que se quedan en mayúsculas al pasar un título de Oracle a texto legible. */
const SIGLAS = new Set(['GSI', 'DT', 'SPS', 'TGU', 'BPM', 'SAC', 'SNC', 'CNBS', 'LCB', 'RT', 'QA', 'BI'])

/**
 * «REVISIÓN TÉCNICA» → «Revisión técnica»; «NEGOCIACIÓN DT» → «Negociación DT». Las siglas conocidas siguen en mayúsculas
 * y los separadores («/», «|», «-») se conservan. Lo que ya viene con mayúsculas y minúsculas se respeta.
 */
export function legible(t: string): string {
  const s = t.trim()
  if (!s || s !== s.toUpperCase()) return s
  return s.toLocaleLowerCase('es').replace(/[\p{L}\p{N}]+/gu, (palabra, pos: number) => {
    if (SIGLAS.has(palabra.toUpperCase())) return palabra.toUpperCase()
    return pos === 0 ? palabra.charAt(0).toLocaleUpperCase('es') + palabra.slice(1) : palabra
  })
}

/** «2026-12-03T09:05:00» → «03/12/2026». Vacío si no hay fecha. */
export function fechaCorta(iso: string | null): string {
  const c = fechaHora(iso)
  return c ? c.slice(0, 10) : ''
}

/** Tono de la insignia según el estado de la gestión. */
export function tonoEstado(estado: string): 'exito' | 'info' | 'advertencia' | 'error' | 'neutra' {
  const e = estado.toUpperCase()
  if (/RECHAZ|ANULA|CANCEL/.test(e)) return 'error'
  if (/CERRAD|FINALIZ|COMPLET|EMITID|APROBAD/.test(e)) return 'exito'
  if (/PENDIEN|DEVUEL|ESPERA/.test(e)) return 'advertencia'
  if (/ABIERT|PROCES/.test(e)) return 'info'
  return 'neutra'
}
