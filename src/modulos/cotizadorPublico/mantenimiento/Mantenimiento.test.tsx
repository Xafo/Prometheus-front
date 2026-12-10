import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../../../compartido/api/cliente'
import { ProveedorCambios, ProveedorToast } from '../../../compartido/ui'
import Mantenimiento from './Mantenimiento'
import { resumenPaso } from './ConstructorTarifas'
import { pasoNuevo } from './EditorPaso'
import { codigoDesde, type Catalogo, type Plan, type PlanResumen, type TarifaVersion } from './tipos'

vi.mock('./api', () => ({
  obtenerCatalogo: vi.fn(), obtenerPlanes: vi.fn(), obtenerPlan: vi.fn(), obtenerFormularioAdmin: vi.fn(),
  crearBorrador: vi.fn(), guardarPasos: vi.fn(), descartarBorrador: vi.fn(), simular: vi.fn(), publicar: vi.fn(),
  crearPlan: vi.fn(), actualizarPlan: vi.fn(), actualizarCampos: vi.fn(), crearCampo: vi.fn(), crearLista: vi.fn(),
  crearAgrupador: vi.fn(), exportarPlan: vi.fn(), importarPlan: vi.fn(),
}))
import * as api from './api'

const catalogo: Catalogo = {
  campos: [
    { codigo: 'TIPO_VEHICULO', etiqueta: 'Tipo de vehículo', tipoDato: 'Lista', lista: 'TIPO_VEHICULO', valorMinimo: null, valorMaximo: null, activo: true },
    { codigo: 'SUMA_ASEGURADA', etiqueta: 'Suma asegurada', tipoDato: 'Numero', lista: null, valorMinimo: 1, valorMaximo: null, activo: true },
  ],
  listas: [{ codigo: 'TIPO_VEHICULO', nombre: 'Tipo', activo: true, items: [
    { codigo: 'TURISMO', etiqueta: 'Turismo', orden: 1, activo: true }, { codigo: 'PICKUP', etiqueta: 'Pick up', orden: 2, activo: true }] }],
  agrupadores: [{ codigo: 'FICO_MAS', nombre: 'Fico +' }],
}
const tabla = pasoNuevo('TablaTasas')
const v1: TarifaVersion = {
  numero: 1, estado: 'Publicada', vigenciaDesde: '2026-01-01T00:00:00Z', vigenciaHasta: null, creadaEn: '2026-01-01T00:00:00Z', creadaPor: 'semilla',
  publicadaEn: '2026-01-01T00:00:00Z', publicadaPor: 'semilla',
  pasos: [{ ...tabla, orden: 1, descripcion: 'Prima neta', campoLookup: 'TIPO_VEHICULO', campoBase: 'SUMA_ASEGURADA',
    tabla: [{ clave: 'TURISMO', rangoDesde: null, rangoHasta: null, tasa: 0.03 }, { clave: 'PICKUP', rangoDesde: null, rangoHasta: null, tasa: 0.0281 }] }],
}
const borrador: TarifaVersion = { ...v1, numero: 2, estado: 'Borrador', publicadaEn: null, publicadaPor: null, vigenciaDesde: null }
const plan = (tarifas: TarifaVersion[]): Plan => ({
  codigo: 'FICO_PLUS', nombre: 'Fico Plus', descripcion: null, activo: true, agrupador: 'FICO_MAS', moneda: 'L', tarifas,
  campos: [{ campo: 'TIPO_VEHICULO', orden: 1, requerido: true, visible: true, usaTarificacion: true }, { campo: 'SUMA_ASEGURADA', orden: 2, requerido: true, visible: true, usaTarificacion: true }],
})
const resumen: PlanResumen = { codigo: 'FICO_PLUS', nombre: 'Fico Plus', descripcion: null, activo: true, agrupador: 'FICO_MAS', moneda: 'L', versionVigente: 1, borrador: null, versiones: 1 }

let actual: Plan
beforeEach(() => {
  vi.resetAllMocks()
  actual = plan([v1])
  vi.mocked(api.obtenerCatalogo).mockResolvedValue(catalogo)
  vi.mocked(api.obtenerPlanes).mockResolvedValue([resumen])
  vi.mocked(api.obtenerPlan).mockImplementation(async () => actual)
  vi.mocked(api.obtenerFormularioAdmin).mockResolvedValue({ plan: 'FICO_PLUS', planNombre: 'Fico Plus', moneda: 'L', campos: [
    { codigo: 'SUMA_ASEGURADA', etiqueta: 'Suma asegurada', tipoDato: 'NUMERO', requerido: true, orden: 1, valorMinimo: 1, valorMaximo: null, opciones: null }] })
  vi.mocked(api.crearBorrador).mockImplementation(async () => { actual = plan([v1, borrador]); return borrador })
  vi.mocked(api.guardarPasos).mockImplementation(async (_c, _n, pasos) => { actual = plan([v1, { ...borrador, pasos }]); return { ...borrador, pasos } })
  vi.mocked(api.publicar).mockImplementation(async () => { actual = plan([{ ...v1, estado: 'Historica' }, { ...borrador, estado: 'Publicada' }]); return borrador })
  vi.mocked(api.simular).mockResolvedValue({ primaNeta: 18240, impuesto: 2736, gastos: 350, total: 21326, desglose: [{ orden: 1, descripcion: 'Prima neta', monto: 18240 }] })
})

const montar = () => render(<ProveedorToast><ProveedorCambios><Mantenimiento /></ProveedorCambios></ProveedorToast>)

describe('Mantenimiento Cotizador Público', () => {
  it('duplica la publicada, cambia una tasa, simula (guardando antes) y publica con vigencia', async () => {
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Duplicar como borrador' }))
    expect(api.crearBorrador).toHaveBeenCalledWith('FICO_PLUS', 1)

    const tasa = await screen.findByLabelText('Paso 1: tasa de Turismo')
    await u.clear(tasa); await u.type(tasa, '0.04')
    expect(screen.getByText('Sin guardar')).toBeInTheDocument()

    await u.type(screen.getByLabelText(/Suma asegurada/, { selector: 'input' }), '456000')
    await u.click(screen.getByRole('button', { name: 'Simular' }))
    await waitFor(() => expect(api.simular).toHaveBeenCalledWith('FICO_PLUS', 2, { SUMA_ASEGURADA: '456000' }))
    expect(vi.mocked(api.guardarPasos).mock.calls[0][2][0].tabla[0].tasa).toBe(0.04)
    expect(await screen.findByText('L 21,326.00')).toBeInTheDocument()

    await u.click(screen.getByRole('button', { name: 'Publicar…' }))
    const dialogo = screen.getByRole('dialog', { name: /Publicar la tarifa v2/ })
    await u.click(within(dialogo).getByRole('button', { name: 'Publicar' }))
    await waitFor(() => expect(api.publicar).toHaveBeenCalledWith('FICO_PLUS', 2, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), null))
    expect(await screen.findByText('Histórica')).toBeInTheDocument()
  })

  it('muestra en cada paso el error que devuelve el servidor al publicar', async () => {
    actual = plan([v1, borrador])
    vi.mocked(api.publicar).mockRejectedValue(new ErrorApi(400, { errors: { 'pasos[0]': ['Paso 1: agrega al menos una fila de tasas.'] } }))
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: 'Publicar…' }))
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publicar' }))
    // Aparece en el aviso general y en el paso (QA: el error dice dónde está).
    expect((await screen.findAllByText('Paso 1: agrega al menos una fila de tasas.')).length).toBeGreaterThanOrEqual(2)
  })

  it('agrega pasos y arma la tabla con las opciones de la lista', async () => {
    actual = plan([v1, { ...borrador, pasos: [] }])
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: '＋ Tabla de tasas' }))
    await u.selectOptions(screen.getByLabelText('Paso 1: campo de la tabla'), 'TIPO_VEHICULO')
    expect(screen.getByLabelText('Paso 1: tasa de Turismo')).toBeInTheDocument()
    expect(screen.getByLabelText('Paso 1: tasa de Pick up')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: '＋ Recargo o descuento fijo' }))
    expect(screen.getByRole('article', { name: /Paso 2: Recargo/ })).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(api.guardarPasos).toHaveBeenCalled())
    const pasos = vi.mocked(api.guardarPasos).mock.calls[0][2]
    expect(pasos.map(p => p.tipoPaso)).toEqual(['TablaTasas', 'Recargo'])
    expect(pasos[0].tabla.map(f => f.clave)).toEqual(['TURISMO', 'PICKUP'])
  })

  it('crea un plan nuevo con un código válido y abre sus campos', async () => {
    vi.mocked(api.crearPlan).mockResolvedValue({ ...plan([]), codigo: 'AUTO_NUEVO', nombre: 'Auto nuevo', campos: [] })
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('button', { name: '＋ Nuevo plan' }))
    const dialogo = screen.getByRole('dialog', { name: 'Nuevo plan' })
    await u.type(within(dialogo).getByLabelText(/Nombre/), 'Auto nuevo')
    await u.click(within(dialogo).getByRole('button', { name: 'Crear plan' }))
    await waitFor(() => expect(api.crearPlan).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'AUTO_NUEVO', nombre: 'Auto nuevo', activo: false })))
  })

  it('crear un campo lo agrega y guarda en el plan en un paso (sin «Guardar campos del plan»)', async () => {
    vi.mocked(api.crearLista).mockResolvedValue({ codigo: 'USO_DEL_VEHICULO', nombre: 'Uso del vehículo', activo: true, items: [] })
    vi.mocked(api.crearCampo).mockImplementation(async c => ({ ...c, activo: true }))
    vi.mocked(api.actualizarCampos).mockImplementation(async (_c, campos) => { actual = { ...actual, campos }; return actual })
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('tab', { name: 'Campos' }))
    await u.type(await screen.findByLabelText('Etiqueta'), 'Uso del vehículo')
    await u.selectOptions(screen.getByLabelText('Tipo de dato'), 'Lista')
    await u.type(screen.getByLabelText(/Opciones/), 'Particular, Comercial, Taxi')
    await u.click(screen.getByRole('button', { name: 'Crear y agregar al plan' }))

    await waitFor(() => expect(api.actualizarCampos).toHaveBeenCalled())
    expect(api.crearLista).toHaveBeenCalledWith({ codigo: 'USO_DEL_VEHICULO', nombre: 'Uso del vehículo', items: [
      { codigo: 'PARTICULAR', etiqueta: 'Particular' }, { codigo: 'COMERCIAL', etiqueta: 'Comercial' }, { codigo: 'TAXI', etiqueta: 'Taxi' }] })
    expect(api.crearCampo).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'USO_DEL_VEHICULO', tipoDato: 'Lista', lista: 'USO_DEL_VEHICULO' }))
    const guardados = vi.mocked(api.actualizarCampos).mock.calls[0][1]
    expect(guardados.map(c => c.campo)).toEqual(['TIPO_VEHICULO', 'SUMA_ASEGURADA', 'USO_DEL_VEHICULO'])
    expect(guardados[2]).toMatchObject({ orden: 3, requerido: false, visible: true })
    expect(await screen.findByText(/creado y agregado al formulario de Fico Plus/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar campos del plan' })).toBeDisabled()
  })

  it('reutiliza la lista de un intento anterior y avisa si el campo ya existe', async () => {
    vi.mocked(api.obtenerCatalogo).mockResolvedValue({ ...catalogo, listas: [...catalogo.listas,
      { codigo: 'COLOR', nombre: 'Color', activo: true, items: [{ codigo: 'ROJO', etiqueta: 'Rojo', orden: 1, activo: true }, { codigo: 'AZUL', etiqueta: 'Azul', orden: 2, activo: true }] }] })
    vi.mocked(api.crearCampo).mockImplementation(async c => ({ ...c, activo: true }))
    vi.mocked(api.actualizarCampos).mockImplementation(async (_c, campos) => { actual = { ...actual, campos }; return actual })
    const u = userEvent.setup()
    montar()
    await u.click(await screen.findByRole('tab', { name: 'Campos' }))
    await u.type(await screen.findByLabelText('Etiqueta'), 'Color')
    await u.selectOptions(screen.getByLabelText('Tipo de dato'), 'Lista')
    await u.type(screen.getByLabelText(/Opciones/), 'Rojo, Azul')
    await u.click(screen.getByRole('button', { name: 'Crear y agregar al plan' }))
    await waitFor(() => expect(api.crearCampo).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'COLOR', lista: 'COLOR' })))
    expect(api.crearLista).not.toHaveBeenCalled()

    await u.type(screen.getByLabelText('Etiqueta'), 'Suma asegurada')
    await u.click(screen.getByRole('button', { name: 'Crear y agregar al plan' }))
    expect(await screen.findByText(/ya está en el formulario de este plan/)).toBeInTheDocument()
  })
})

describe('utilidades', () => {
  it('codigoDesde arma códigos válidos', () => {
    expect(codigoDesde('Número de chasis')).toBe('NUMERO_DE_CHASIS')
    expect(codigoDesde('Fico +')).toBe('FICO')
    expect(codigoDesde('4x4')).toBe('C_4X4')
  })
  it('resumenPaso describe cada paso en una línea', () => {
    expect(resumenPaso(v1.pasos[0], catalogo)).toBe('Según Tipo de vehículo, Suma asegurada × tasa (2 opciones)')
    expect(resumenPaso({ ...pasoNuevo('Recargo'), monto: 15 }, catalogo)).toBe('Siempre cobrar aparte un porcentaje de 15%')
  })
})
