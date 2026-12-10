import { describe, expect, it } from 'vitest'
import { agruparRecorrido, diasEntre, faseGestion, hitosEmision } from './resumen'
import type { MovimientoGestion } from './tipos'

const mov = (correlativo: number, codEtapa: number, etapa: string, ini: string, fin: string | null): MovimientoGestion => ({
  correlativo, codEtapa, etapa, etapaDescripcion: '', estadoEtapa: fin ? 'COMPLETADA' : 'EN PROCESO', fechaAsignacion: ini, fechaFin: fin,
})

describe('faseGestion', () => {
  it('finalizada si hay fecha de fin o el estado es de cierre', () => {
    expect(faseGestion({ estado: 'ABIERTA', fechaFin: '2026-12-01T10:00:00' })).toBe('finalizada')
    expect(faseGestion({ estado: 'CERRADA', fechaFin: null })).toBe('finalizada')
    expect(faseGestion({ estado: 'EMITIDA', fechaFin: null })).toBe('finalizada')
  })
  it('detenida si fue rechazada, anulada o cancelada, aunque tenga fecha de fin', () => {
    expect(faseGestion({ estado: 'RECHAZADA', fechaFin: '2026-12-01T10:00:00' })).toBe('detenida')
    expect(faseGestion({ estado: 'ANULADA', fechaFin: null })).toBe('detenida')
    expect(faseGestion({ estado: 'CANCELADA', fechaFin: null })).toBe('detenida')
  })
  it('recibida con un solo movimiento abierto; si no, en trámite', () => {
    const abierto = [mov(1, 12, 'RECEPTORIA', '2026-12-01T09:00:00', null)]
    expect(faseGestion({ estado: 'ABIERTA', fechaFin: null }, abierto)).toBe('recibida')
    expect(faseGestion({ estado: 'ABIERTA', fechaFin: null }, [...abierto, mov(2, 13, 'COMERCIAL', '2026-12-02T09:00:00', null)])).toBe('en-tramite')
    expect(faseGestion({ estado: 'ABIERTA', fechaFin: null })).toBe('en-tramite')
  })
})

describe('agruparRecorrido', () => {
  it('une los movimientos consecutivos de la misma etapa', () => {
    const b = agruparRecorrido([
      mov(1, 13, 'COMERCIAL', '2026-12-01T09:00:00', '2026-12-01T12:00:00'),
      mov(2, 13, 'COMERCIAL', '2026-12-01T12:00:00', '2026-12-02T10:00:00'),
      mov(3, 15, 'ANÁLISIS', '2026-12-02T10:00:00', null),
    ])
    expect(b).toHaveLength(2)
    expect(b[0]).toMatchObject({ codEtapa: 13, inicio: '2026-12-01T09:00:00', fin: '2026-12-02T10:00:00', movimientos: 2, vuelta: 1, actual: false })
    expect(b[1]).toMatchObject({ codEtapa: 15, fin: null, movimientos: 1, vuelta: 1, actual: true })
  })
  it('cuenta las veces que la gestión vuelve a una etapa', () => {
    const b = agruparRecorrido([
      mov(1, 13, 'COMERCIAL', '2026-12-01T09:00:00', '2026-12-01T10:00:00'),
      mov(2, 15, 'ANÁLISIS', '2026-12-01T10:00:00', '2026-12-01T11:00:00'),
      mov(3, 13, 'COMERCIAL', '2026-12-01T11:00:00', '2026-12-01T12:00:00'),
      mov(4, 15, 'ANÁLISIS', '2026-12-01T12:00:00', null),
    ])
    expect(b.map(x => [x.codEtapa, x.vuelta])).toEqual([[13, 1], [15, 1], [13, 2], [15, 2]])
  })
  it('sin movimientos no hay bloques, y si el último está cerrado ninguno es el actual', () => {
    expect(agruparRecorrido([])).toEqual([])
    expect(agruparRecorrido([mov(1, 22, 'ENTREGA DEFINITIVA', '2026-12-01T09:00:00', '2026-12-01T10:00:00')])[0].actual).toBe(false)
  })
})

describe('diasEntre', () => {
  it('cuenta días enteros entre dos fechas o hasta ahora', () => {
    expect(diasEntre('2026-12-01T09:00:00', '2026-12-03T08:00:00')).toBe(1)
    expect(diasEntre('2026-12-01T09:00:00', '2026-12-03T09:00:00')).toBe(2)
    expect(diasEntre('2026-11-30T09:00:00', null, new Date('2026-12-03T10:00:00'))).toBe(3)
  })
  it('nunca es negativo ni falla con fechas vacías', () => {
    expect(diasEntre('2026-12-05T09:00:00', '2026-12-03T09:00:00')).toBe(0)
    expect(diasEntre(null)).toBe(0)
    expect(diasEntre('no es fecha')).toBe(0)
  })
})

describe('hitosEmision', () => {
  const ruta = [mov(1, 12, 'RECEPTORIA', 'a', 'b'), mov(2, 13, 'COMERCIAL', 'b', 'c'), mov(3, 15, 'ANÁLISIS', 'c', null)]
  const estados = (r: ReturnType<typeof hitosEmision>) => r.hitos.map(h => h.estado)

  it('marca hecho, actual y pendiente', () => {
    const r = hitosEmision(ruta, 15)
    expect(r.hitos.map(h => h.nombre)).toEqual(['Recepción', 'Comercial', 'Análisis', 'Suscripción', 'Impresión', 'Distribución', 'Entregada'])
    expect(estados(r)).toEqual(['hecho', 'hecho', 'actual', 'pendiente', 'pendiente', 'pendiente', 'pendiente'])
    expect(r.lateral).toBeNull()
  })
  it('agrupa varias etapas en un hito (unidad médica y reaseguro son Análisis; la prefactura es Suscripción)', () => {
    expect(estados(hitosEmision(ruta, 17))[2]).toBe('actual')
    expect(estados(hitosEmision(ruta, 18))[2]).toBe('actual')
    expect(estados(hitosEmision(ruta, 222))[3]).toBe('actual')
  })
  it('con una etapa lateral, el último hito alcanzado queda actual y la lateral se informa aparte', () => {
    const r = hitosEmision([...ruta.slice(0, 2), mov(3, 15, 'ANÁLISIS', 'c', 'd'), mov(4, 14, 'CLIENTE', 'd', null)], 14)
    expect(estados(r)).toEqual(['hecho', 'hecho', 'actual', 'pendiente', 'pendiente', 'pendiente', 'pendiente'])
    expect(r.lateral).toEqual({ codEtapa: 14, etapa: 'CLIENTE' })
  })
  it('si la gestión volvió atrás, los hitos posteriores quedan pendientes', () => {
    const r = hitosEmision([...ruta, mov(4, 19, 'SUSCRIPCIÓN', 'd', 'e'), mov(5, 15, 'ANÁLISIS', 'e', null)], 15)
    expect(estados(r)[3]).toBe('pendiente')
  })
  it('terminada: todo hasta la entrega queda hecho', () => {
    const r = hitosEmision([mov(1, 22, 'ENTREGA DEFINITIVA', 'a', 'b')], 22, true)
    expect(estados(r).slice(0, 7)).toEqual(['hecho', 'hecho', 'hecho', 'hecho', 'hecho', 'hecho', 'hecho'])
  })
})
