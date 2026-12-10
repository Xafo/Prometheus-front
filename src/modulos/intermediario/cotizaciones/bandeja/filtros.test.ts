import { describe, expect, it } from 'vitest'
import { aConsultaApi, aParametros, desdeParametros, filtrosPorDefecto, rangoDePreset } from './filtros'

const hoy = new Date(2026, 2, 15) // 15 mar 2026 (hora local)

describe('presets de fecha', () => {
  it('hoy, 7 días, 30 días y este mes', () => {
    expect(rangoDePreset('hoy', hoy)).toEqual({ desde: '2026-03-15', hasta: '2026-03-15' })
    expect(rangoDePreset('7', hoy)).toEqual({ desde: '2026-03-09', hasta: '2026-03-15' })
    expect(rangoDePreset('30', hoy)).toEqual({ desde: '2026-02-14', hasta: '2026-03-15' })
    expect(rangoDePreset('mes', hoy)).toEqual({ desde: '2026-03-01', hasta: '2026-03-15' })
  })
})

describe('filtros en la URL', () => {
  it('sin parámetros equivale a los valores por defecto', () => {
    expect(desdeParametros(new URLSearchParams(), hoy)).toEqual(filtrosPorDefecto(hoy))
  })

  it('ida y vuelta conserva los filtros', () => {
    const f = { ...filtrosPorDefecto(hoy), preset: 'personalizado' as const, desde: '2026-01-01', hasta: '2026-01-31', plan: 'AU01|010', texto: 'lopez', pagina: 3, tamano: 50, orden: 'primaTotal' as const, desc: false }
    expect(desdeParametros(aParametros(f, hoy), hoy)).toEqual(f)
  })

  it('los valores por defecto no ensucian la URL', () => {
    expect(aParametros(filtrosPorDefecto(hoy), hoy).toString()).toBe('')
  })

  it('ignora valores inválidos en lugar de romper', () => {
    const f = desdeParametros(new URLSearchParams('r=xx&tam=7&ord=password&pag=-4&desde=malo&hasta=malo'), hoy)
    expect(f.preset).toBe('30')
    expect(f.tamano).toBe(25)
    expect(f.orden).toBe('fechaIngreso')
    expect(f.pagina).toBe(1)
  })

  it('la consulta a la API nunca incluye al usuario', () => {
    const q = aConsultaApi({ ...filtrosPorDefecto(hoy), plan: 'AU01|010', texto: ' ana ' })
    expect(q.get('codProd')).toBe('AU01')
    expect(q.get('codPlan')).toBe('010')
    expect(q.get('texto')).toBe('ana')
    expect([...q.keys()].some(k => k.toLowerCase().includes('usuario'))).toBe(false)
  })

  it('sin paginar no manda pagina ni tamano (exportación)', () => {
    const q = aConsultaApi(filtrosPorDefecto(hoy), { sinPaginar: true })
    expect(q.has('pagina')).toBe(false)
    expect(q.has('tamano')).toBe(false)
  })
})
