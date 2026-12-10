import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../../compartido/api/cliente'
import CotizadorPublico from './CotizadorPublico'
import { validarCampo } from './FormularioDinamico'
import type { CampoFormulario, Formulario, ResultadoCotizacion } from './tipos'

vi.mock('./api', () => ({ obtenerPlanes: vi.fn(), obtenerFormulario: vi.fn(), cotizar: vi.fn() }))
import * as api from './api'

const campos: CampoFormulario[] = [
  { codigo: 'TIPO_VEHICULO', etiqueta: 'Tipo de vehículo', tipoDato: 'LISTA', requerido: true, orden: 1, valorMinimo: null, valorMaximo: null,
    opciones: [{ codigo: 'TURISMO', etiqueta: 'Turismo' }, { codigo: 'PICKUP', etiqueta: 'Pick up' }] },
  { codigo: 'SUMA_ASEGURADA', etiqueta: 'Suma asegurada', tipoDato: 'NUMERO', requerido: true, orden: 2, valorMinimo: 50000, valorMaximo: 5000000, opciones: null },
]
const formulario: Formulario = { plan: 'FICO_PLUS', planNombre: 'Fico Plus', moneda: 'L', campos }
const oferta = (plan: string, planNombre: string, neta: number) => {
  const impuesto = Math.round(neta * 0.15 * 100) / 100
  return { plan, planNombre, version: 1, primaNeta: neta, impuesto, gastos: 350, total: neta + impuesto + 350,
    desglose: [{ orden: 1, descripcion: 'Prima neta', monto: neta }, { orden: 2, descripcion: 'Impuesto', monto: impuesto }, { orden: 3, descripcion: 'Gastos de emisión', monto: 350 }] }
}
// Cifras del Excel Fico Plus: Turismo 456,000 → neta 13,680 → total 16,082; Autos 15,295.40.
const resultado: ResultadoCotizacion = {
  moneda: 'L', fecha: '2026-12-02', agrupador: 'Fico +',
  oferta: oferta('FICO_PLUS', 'Fico Plus', 13680),
  alternativas: [oferta('AUTOS', 'Autos', 12996)],
  datos: [{ campo: 'SUMA_ASEGURADA', etiqueta: 'Suma asegurada', valor: '456,000' }],
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(api.obtenerPlanes).mockResolvedValue([
    { codigo: 'FICO_PLUS', nombre: 'Fico Plus', descripcion: 'Autos Fico Plus', moneda: 'L', agrupador: 'Fico +' },
  ])
  vi.mocked(api.obtenerFormulario).mockResolvedValue(formulario)
  vi.mocked(api.cotizar).mockResolvedValue(resultado)
})

const llegarADatos = async () => {
  const u = userEvent.setup()
  render(<CotizadorPublico />)
  await u.click(await screen.findByRole('button', { name: /Fico Plus/ }))
  await screen.findByRole('heading', { name: /Datos para cotizar Fico Plus/ })
  return u
}

describe('Cotizador Público', () => {
  it('cotiza de punta a punta con las cifras del Excel y muestra el comparativo', async () => {
    const u = await llegarADatos()
    await u.selectOptions(screen.getByLabelText(/Tipo de vehículo/), 'TURISMO')
    await u.type(screen.getByLabelText(/Suma asegurada/), '456,000')
    await u.click(screen.getByRole('button', { name: 'Siguiente' }))
    await u.click(await screen.findByRole('button', { name: 'Calcular prima' }))

    expect(api.cotizar).toHaveBeenCalledWith('FICO_PLUS', { TIPO_VEHICULO: 'TURISMO', SUMA_ASEGURADA: '456000' })
    expect((await screen.findAllByText('L 16,082.00')).length).toBeGreaterThan(0)
    expect(screen.getByText('L 15,295.40')).toBeInTheDocument()
    expect(screen.getByText(/Menor prima/)).toBeInTheDocument()
    expect(screen.getAllByText(/no constituye una cotización formal/i).length).toBeGreaterThan(0)
  })

  it('no deja avanzar con datos inválidos y marca cada campo', async () => {
    const u = await llegarADatos()
    await u.type(screen.getByLabelText(/Suma asegurada/), '100')
    await u.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('Completa «Tipo de vehículo».')).toBeInTheDocument()
    expect(screen.getByText(/mayor o igual a 50,000/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Calcular prima' })).toBeNull()
    expect(api.cotizar).not.toHaveBeenCalled()
  })

  it('si el servidor rechaza un dato, vuelve al formulario con el campo marcado', async () => {
    vi.mocked(api.cotizar).mockRejectedValue(new ErrorApi(400, { errors: { SUMA_ASEGURADA: ['Fuera de rango.'] } }))
    const u = await llegarADatos()
    await u.selectOptions(screen.getByLabelText(/Tipo de vehículo/), 'TURISMO')
    await u.type(screen.getByLabelText(/Suma asegurada/), '456000')
    await u.click(screen.getByRole('button', { name: 'Siguiente' }))
    await u.click(await screen.findByRole('button', { name: 'Calcular prima' }))
    await waitFor(() => expect(screen.getAllByText('Fuera de rango.').length).toBeGreaterThanOrEqual(1))
    expect(screen.getByRole('heading', { name: /Datos para cotizar/ })).toBeInTheDocument()
  })

  it('valida como el servidor', () => {
    expect(validarCampo(campos[1], '')).toBe('Completa «Suma asegurada».')
    expect(validarCampo(campos[1], 'abc')).toMatch(/número/)
    expect(validarCampo(campos[1], '6000000')).toMatch(/menor o igual/)
    expect(validarCampo(campos[1], '456000')).toBe('')
  })
})

describe('rangos en la ayuda', () => {
  it('los años no llevan separador de miles; las sumas sí', () => {
    const anio: CampoFormulario = { ...campos[1], codigo: 'ANIO', etiqueta: 'Año', valorMinimo: 1980, valorMaximo: 2027 }
    expect(validarCampo(anio, '1970')).toBe('Debe ser mayor o igual a 1980.')
    expect(validarCampo(campos[1], '100')).toBe('Debe ser mayor o igual a 50,000.')
  })
})
