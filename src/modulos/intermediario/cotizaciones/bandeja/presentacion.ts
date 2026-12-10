import { dinero } from '../../../../compartido/formato/dinero'
import type { Cotizacion } from './tipos'

export const monto = (c: Cotizacion, valor: number) => dinero(valor, c.codMoneda === 'US' ? 'US' : 'L')

export function fechaCorta(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

export type Tono = 'neutra' | 'info' | 'exito' | 'advertencia'

/** "N/A" significa que aún no hay gestión (flujo de aprobación) asociada. */
export function etapaVisible(etapa: string): { texto: string; tono: Tono } {
  const e = etapa.trim()
  if (!e || e === 'N/A') return { texto: 'Cotizada', tono: 'neutra' }
  if (/aprob|emiti/i.test(e)) return { texto: e, tono: 'exito' }
  if (/rechaz|anul|cancel/i.test(e)) return { texto: e, tono: 'advertencia' }
  return { texto: e, tono: 'info' }
}

export function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
