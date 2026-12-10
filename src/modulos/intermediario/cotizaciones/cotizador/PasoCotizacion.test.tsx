import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PasoCotizacion, formaInicial, mismaForma, textoCuotas } from './PasoCotizacion'
import type { DetalleCotizador, FormaPago, Prima } from './tipos'

vi.mock('./api', () => ({ obtenerFormasPago: vi.fn(), tarificar: vi.fn(), obtenerCoberturas: vi.fn() }))
import * as api from './api'

const formas: FormaPago[] = [
  { codigo: '001-01', nombre: 'CONTADO', giros: 1 },
  { codigo: '003-01', nombre: 'TRIMESTRAL', giros: 4 },
]
const sinCalcular: Prima = { calculada: false, moneda: 'L', neta: 0, gastos: 0, recargos: 0, impuesto: 0, total: 0 }
const contado: Prima = { calculada: true, moneda: 'L', neta: 1000, gastos: 30, recargos: 0, impuesto: 154.5, total: 1184.5, formaPago: '001-01', primeraCuota: 1184.5, cuotasRestantes: 0, montoCuota: 0 }
const trimestral: Prima = { ...contado, recargos: 20, total: 1207.5, formaPago: '003-01', primeraCuota: 314.4, cuotasRestantes: 3, montoCuota: 297.7 }
const detalle = {
  cotizacion: { idepol: 9, codMoneda: 'L' }, certificados: [{ numero: 1 }],
} as unknown as DetalleCotizador

const montar = (prima: Prima, desactualizada = false, alTarificar = vi.fn()) =>
  render(<PasoCotizacion detalle={detalle} prima={prima} desactualizada={desactualizada} alTarificar={alTarificar} alContinuar={vi.fn()} alAtras={vi.fn()} />)

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(api.obtenerFormasPago).mockResolvedValue(formas)
  vi.mocked(api.obtenerCoberturas).mockResolvedValue([])
  vi.mocked(api.tarificar).mockImplementation(async (_i, f) => (f === '003-01' ? trimestral : contado))
})

describe('reglas de la forma de pago', () => {
  it('compara la modalidad por valor y elige Contado', () => {
    expect(mismaForma('001-01', '001-1')).toBe(true)
    expect(mismaForma('001-01', '002-01')).toBe(false)
    expect(mismaForma('001-01', undefined)).toBe(false)
    expect(formaInicial(formas)?.codigo).toBe('001-01')
    expect(formaInicial([formas[1]])?.codigo).toBe('003-01')
    expect(formaInicial([formas[1], { ...formas[1], codigo: '004-01' }])).toBeNull()
  })
  it('describe las cuotas reales', () => {
    expect(textoCuotas(contado, 'L')).toBe('Pago único')
    expect(textoCuotas(trimestral, 'L')).toMatch(/^Primer pago L.*314\.40 · luego 3 pagos de L.*297\.70$/)
  })
})

describe('PasoCotizacion', () => {
  it('sin prima: calcula sola con Contado al entrar', async () => {
    const alTarificar = vi.fn()
    montar(sinCalcular, false, alTarificar)
    await waitFor(() => expect(api.tarificar).toHaveBeenCalledWith(9, '001-01'))
    expect(alTarificar).toHaveBeenCalledWith(contado)
    expect(await screen.findByText('Pago único')).toBeInTheDocument()
    expect(api.tarificar).toHaveBeenCalledTimes(1)
  })

  it('ya calculada: preselecciona la forma grabada sin volver a tarificar, y tocarla no recalcula', async () => {
    montar(trimestral)
    const trim = await screen.findByRole('radio', { name: /TRIMESTRAL/ })
    await waitFor(() => expect(trim).toHaveAttribute('aria-checked', 'true'))
    expect(screen.getByText(/luego 3 pagos/)).toBeInTheDocument()
    await userEvent.click(trim)
    expect(api.tarificar).not.toHaveBeenCalled()
    // Otra forma sí llama a TARIFICA y pasa a mostrarse como calculada.
    await userEvent.click(screen.getByRole('radio', { name: /CONTADO/ }))
    await waitFor(() => expect(api.tarificar).toHaveBeenCalledWith(9, '001-01'))
    expect(await screen.findAllByText('Calculado')).toHaveLength(2)
  })

  it('si falla el cambio, conserva la forma de pago de la prima mostrada', async () => {
    vi.mocked(api.tarificar).mockRejectedValueOnce(new Error('Tarificación rechazada'))
    montar(contado)
    const contadoRadio = await screen.findByRole('radio', { name: /CONTADO/ })
    const trimestralRadio = screen.getByRole('radio', { name: /TRIMESTRAL/ })
    await userEvent.click(trimestralRadio)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(contadoRadio).toHaveAttribute('aria-checked', 'true')
    expect(trimestralRadio).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByText('Pago único')).toBeInTheDocument()
  })

  it('si cambiaron los datos particulares, recalcula con la misma forma', async () => {
    montar(trimestral, true)
    await waitFor(() => expect(api.tarificar).toHaveBeenCalledWith(9, '003-01'))
    expect(api.tarificar).toHaveBeenCalledTimes(1)
  })
})
