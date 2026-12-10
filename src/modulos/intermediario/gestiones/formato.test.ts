import { describe, expect, it } from 'vitest'
import { fechaCorta, legible } from './formato'

describe('legible', () => {
  it('pasa los títulos de Oracle a texto legible', () => {
    expect(legible('REVISIÓN TÉCNICA')).toBe('Revisión técnica')
    expect(legible('  EMISIÓN DE PÓLIZAS ')).toBe('Emisión de pólizas')
  })
  it('respeta lo que ya viene con mayúsculas y minúsculas', () => {
    expect(legible('Recepción')).toBe('Recepción')
  })
  it('conserva las siglas en mayúsculas', () => {
    expect(legible('NEGOCIACIÓN DT')).toBe('Negociación DT')
    expect(legible('MEJORAS DESDE SEGUROS ONLINE GSI')).toBe('Mejoras desde seguros online GSI')
    expect(legible('SPS TGU BPM SAC SNC CNBS LCB RT QA BI')).toBe('SPS TGU BPM SAC SNC CNBS LCB RT QA BI')
    expect(legible('GSI REVISIÓN')).toBe('GSI revisión')
  })
  it('conserva los separadores', () => {
    expect(legible('SUSCRIPCIÓN / PÓLIZA EN PREFACTURA')).toBe('Suscripción / póliza en prefactura')
    expect(legible('COBRANZAS | CNBS - LCB')).toBe('Cobranzas | CNBS - LCB')
  })
  it('no confunde una sigla con parte de otra palabra', () => {
    expect(legible('BIENES DTO')).toBe('Bienes dto')
  })
})

describe('fechaCorta', () => {
  it('da solo día, mes y año', () => {
    expect(fechaCorta('2026-12-03T09:05:00')).toBe('03/12/2026')
    expect(fechaCorta(null)).toBe('')
  })
})
