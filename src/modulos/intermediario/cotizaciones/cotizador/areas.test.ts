import { describe, expect, it } from 'vitest'
import { nombreArea, presentacionArea } from './areas'

describe('presentación de las áreas', () => {
  it('elige el ícono por el nombre del área', () => {
    expect(presentacionArea('AUTOS').icono).toBe('auto')
    expect(presentacionArea('DIVERSOS').icono).toBe('edificio')
    expect(presentacionArea('DAÑOS').icono).toBe('edificio')
    expect(presentacionArea('PERSONAS').icono).toBe('salud')
    expect(presentacionArea('Fianzas').icono).toBe('escudo')
  })
  it('muestra el nombre en tipo oración', () => {
    expect(nombreArea('AUTOS')).toBe('Autos')
    expect(nombreArea('DAÑOS')).toBe('Daños')
    expect(nombreArea('Gastos Médicos')).toBe('Gastos Médicos')
  })
})
