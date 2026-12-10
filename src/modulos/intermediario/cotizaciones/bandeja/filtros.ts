import type { CampoOrden, FiltrosBandeja, Preset } from './tipos'

export const TAMANOS = [10, 25, 50, 100] as const
const ORDENES: CampoOrden[] = ['fechaIngreso', 'idepol', 'cliente', 'primaTotal', 'plan']

export const aISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function sumarDias(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Rango de un atajo, en hora local. */
export function rangoDePreset(preset: Exclude<Preset, 'personalizado'>, hoy: Date): { desde: string; hasta: string } {
  const h = aISO(hoy)
  switch (preset) {
    case 'hoy': return { desde: h, hasta: h }
    case '7': return { desde: aISO(sumarDias(hoy, -6)), hasta: h }
    case 'mes': return { desde: aISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: h }
    default: return { desde: aISO(sumarDias(hoy, -29)), hasta: h }
  }
}

export function filtrosPorDefecto(hoy: Date): FiltrosBandeja {
  return { preset: '30', ...rangoDePreset('30', hoy), plan: '', puntoServicio: '', texto: '', pagina: 1, tamano: 25, orden: 'fechaIngreso', desc: true }
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/

/** La URL es la fuente de verdad: se puede copiar, recargar o volver atrás sin perder los filtros. */
export function desdeParametros(p: URLSearchParams, hoy: Date): FiltrosBandeja {
  const base = filtrosPorDefecto(hoy)
  const preset = (p.get('r') as Preset | null) ?? base.preset
  let rango = { desde: base.desde, hasta: base.hasta }
  if (preset === 'personalizado') {
    const d = p.get('desde'), h = p.get('hasta')
    if (d && h && FECHA.test(d) && FECHA.test(h)) rango = { desde: d, hasta: h }
  } else if (['hoy', '7', '30', 'mes'].includes(preset)) {
    rango = rangoDePreset(preset as Exclude<Preset, 'personalizado'>, hoy)
  }
  const tam = Number(p.get('tam'))
  const ord = p.get('ord') as CampoOrden | null
  return {
    preset: ['hoy', '7', '30', 'mes', 'personalizado'].includes(preset) ? preset : base.preset,
    ...rango,
    plan: p.get('plan') ?? '',
    puntoServicio: p.get('punto') ?? '',
    texto: p.get('q') ?? '',
    pagina: Math.max(1, Number(p.get('pag')) || 1),
    tamano: (TAMANOS as readonly number[]).includes(tam) ? tam : base.tamano,
    orden: ord && ORDENES.includes(ord) ? ord : base.orden,
    desc: p.get('dir') !== 'asc',
  }
}

/** Solo escribe lo que difiere del valor por defecto, para URLs cortas. */
export function aParametros(f: FiltrosBandeja, hoy: Date): URLSearchParams {
  const base = filtrosPorDefecto(hoy)
  const p = new URLSearchParams()
  if (f.preset !== base.preset) p.set('r', f.preset)
  if (f.preset === 'personalizado') { p.set('desde', f.desde); p.set('hasta', f.hasta) }
  if (f.plan) p.set('plan', f.plan)
  if (f.puntoServicio) p.set('punto', f.puntoServicio)
  if (f.texto) p.set('q', f.texto)
  if (f.pagina > 1) p.set('pag', String(f.pagina))
  if (f.tamano !== base.tamano) p.set('tam', String(f.tamano))
  if (f.orden !== base.orden) p.set('ord', f.orden)
  if (f.desc !== base.desc) p.set('dir', f.desc ? 'desc' : 'asc')
  return p
}

/** Parámetros para la API (el usuario nunca se manda: lo pone el servidor). */
export function aConsultaApi(f: FiltrosBandeja, extra: { sinPaginar?: boolean } = {}): URLSearchParams {
  const q = new URLSearchParams({ desde: f.desde, hasta: f.hasta, orden: f.orden, dir: f.desc ? 'desc' : 'asc' })
  if (f.plan) { const [prod, plan] = f.plan.split('|'); q.set('codProd', prod); q.set('codPlan', plan) }
  if (f.puntoServicio) q.set('puntoServicio', f.puntoServicio)
  if (f.texto.trim()) q.set('texto', f.texto.trim())
  if (!extra.sinPaginar) { q.set('pagina', String(f.pagina)); q.set('tamano', String(f.tamano)) }
  return q
}
