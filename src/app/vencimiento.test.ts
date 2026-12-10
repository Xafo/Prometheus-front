import { describe, expect, it } from 'vitest'
import { debeAvisar, segundosRestantes } from './vencimiento'

describe('vencimiento de sesión', () => {
  it('cuenta los segundos desde la última actividad', () => {
    expect(segundosRestantes(0, 20, 0)).toBe(1200)
    expect(segundosRestantes(0, 20, 600_000)).toBe(600)
  })
  it('no baja de cero', () => {
    expect(segundosRestantes(0, 1, 999_999)).toBe(0)
  })
  it('avisa a los 2 minutos', () => {
    expect(debeAvisar(121, 20)).toBe(false)
    expect(debeAvisar(120, 20)).toBe(true)
  })
  it('con sesiones cortas avisa a la mitad', () => {
    expect(debeAvisar(31, 1)).toBe(false)
    expect(debeAvisar(30, 1)).toBe(true)
  })
})
