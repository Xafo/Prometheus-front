import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { Pasos, ProveedorCambios, ProveedorToast } from '../../../../compartido/ui'
import { DatosParticulares, aFechaInput, validarCampo, type ManejadorDatos } from './DatosParticulares'
import { PasoCliente, clienteVacio, validarIdentidad, type DatosCliente } from './PasoCliente'
import { PasoCondiciones } from './PasoCondiciones'
import { PasoProducto } from './PasoProducto'
import { leerError } from './errores'
import type { Opcion, PlanCotizable } from './tipos'
import { createRef, useState } from 'react'

vi.mock('./api', () => ({
  obtenerAreas: vi.fn(), obtenerPlanes: vi.fn(), planVigente: vi.fn(), buscarCliente: vi.fn(),
  obtenerMonedas: vi.fn(), obtenerSucursales: vi.fn(), obtenerPuntosServicio: vi.fn(), crearCotizacion: vi.fn(),
  obtenerDatos: vi.fn(), obtenerListaDato: vi.fn(), obtenerListasDato: vi.fn(), guardarDatos: vi.fn(),
}))
import * as api from './api'
vi.mock('../bandeja/api', () => ({ listarCotizaciones: vi.fn() }))
import * as apiBandeja from '../bandeja/api'

const plan = (extra: Partial<PlanCotizable> = {}): PlanCotizable => ({
  clave: 'AU01-010-001-T', producto: 'AU01', plan: '010', revision: '001', moneda: 'T', descripcion: 'Autos Full',
  reglas: { ubicacion: false, inventario: false, equipo: false, maximoCertificados: 12, permiteAgregarCertificados: true }, ...extra,
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(apiBandeja.listarCotizaciones).mockResolvedValue({ elementos: [], total: 0, pagina: 1, tamano: 25 })
})

describe('reglas puras', () => {
  it('valida la identidad como el servidor', () => {
    expect(validarIdentidad('0801199012345')).toBeNull()
    expect(validarIdentidad('080119901234')).not.toBeNull()
    expect(validarIdentidad('9901199012345')).not.toBeNull()
    expect(validarIdentidad('0000000000000')).not.toBeNull()
    expect(validarIdentidad('1111111111111')).not.toBeNull()
  })
  it('convierte fechas dd/MM/yyyy al input date', () => {
    expect(aFechaInput('05/03/2026')).toBe('2026-03-05')
    expect(aFechaInput('2026-03-05')).toBe('2026-03-05')
    expect(aFechaInput(null)).toBe('')
  })
  it('lee ProblemDetails y errores por campo, sin mostrar errores de servidor', () => {
    expect(leerError(new ErrorApi(422, { title: 'Dato inválido' })).mensaje).toBe('Dato inválido')
    const v = leerError(new ErrorApi(400, { errors: { nombre: ['Escribe el nombre.'] } }))
    expect(v.campos.nombre).toBe('Escribe el nombre.')
    expect(leerError(new ErrorApi(500, { title: 'ORA-00001' }), 'Falla').mensaje).toBe('Error de conexión, valide su internet e intente de nuevo.')
    expect(leerError(new Error('x'), 'Falla').sugerencia).toBe('Código de error: 500.')
  })
})

describe('Pasos', () => {
  it('marca el actual y solo deja navegar a los alcanzados', async () => {
    const elegir = vi.fn()
    render(<Pasos pasos={['A', 'B', 'C']} actual={1} alcanzado={1} alElegir={elegir} />)
    expect(screen.getAllByText('B')[0].closest('li')).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('button', { name: /Volver a C/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Volver a A/ }))
    expect(elegir).toHaveBeenCalledWith(0)
  })
})

describe('PasoProducto', () => {
  it('elige área, filtra planes y verifica vigencia antes de continuar', async () => {
    vi.mocked(api.obtenerAreas).mockResolvedValue([{ codigo: '0001', descripcion: 'AUTOS' }])
    vi.mocked(api.obtenerPlanes).mockResolvedValue([plan(), plan({ clave: 'AU01-011-001-T', plan: '011', descripcion: 'Autos RC' })])
    vi.mocked(api.planVigente).mockResolvedValue({ vigente: true, existe: true })
    const elegir = vi.fn()
    render(<PasoProducto alElegir={elegir} />)
    await userEvent.click(await screen.findByRole('button', { name: /^Autos Vehículos/ }))
    await screen.findByText('Autos Full')
    await userEvent.type(screen.getByLabelText('Buscar plan'), 'RC')
    expect(screen.queryByText('Autos Full')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Autos RC/ }))
    await waitFor(() => expect(elegir).toHaveBeenCalledWith(expect.objectContaining({ clave: 'AU01-011-001-T' })))
  })
  it('no continúa con un plan vencido', async () => {
    vi.mocked(api.obtenerAreas).mockResolvedValue([{ codigo: '0001', descripcion: 'AUTOS' }])
    vi.mocked(api.obtenerPlanes).mockResolvedValue([plan()])
    vi.mocked(api.planVigente).mockResolvedValue({ vigente: false, existe: true })
    const elegir = vi.fn()
    render(<PasoProducto alElegir={elegir} />)
    await userEvent.click(await screen.findByRole('button', { name: /^Autos Vehículos/ }))
    await userEvent.click(await screen.findByRole('button', { name: /Autos Full/ }))
    expect(await screen.findByText(/vencido/)).toBeInTheDocument()
    expect(elegir).not.toHaveBeenCalled()
  })
})

function ClienteHost({ alContinuar }: { alContinuar: () => void }) {
  const [d, setD] = useState<DatosCliente>(clienteVacio)
  return <PasoCliente datos={d} alCambiar={setD} alContinuar={alContinuar} alAtras={vi.fn()} />
}

describe('PasoCliente', () => {
  it('rechaza una identidad inválida sin consultar', async () => {
    render(<ClienteHost alContinuar={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Identidad'), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText(/13 dígitos/, { selector: '[role=alert]' })).toBeInTheDocument()
    expect(api.buscarCliente).not.toHaveBeenCalled()
  })
  it('completa los datos del cliente encontrado', async () => {
    vi.mocked(api.buscarCliente).mockResolvedValue({ codCli: '1', nombre: 'MARÍA LÓPEZ', telefono: '', celular: '9999', email: 'm@x.hn', direccion: 'COL X', bloqueado: false, esGenerico: false })
    render(<ClienteHost alContinuar={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Identidad'), '0801199012345')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByDisplayValue('MARÍA LÓPEZ')).toBeInTheDocument()
    expect(screen.getByText(/Cliente encontrado/)).toBeInTheDocument()
  })
  it('bloquea la continuación si el cliente está bloqueado (PEP)', async () => {
    vi.mocked(api.buscarCliente).mockResolvedValue({ codCli: '1', nombre: 'X', telefono: '', celular: '', email: '', direccion: '', bloqueado: true, esGenerico: false })
    const seguir = vi.fn()
    render(<ClienteHost alContinuar={seguir} />)
    await userEvent.type(screen.getByLabelText('Identidad'), '0501198511111')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText(/no se puede cotizar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled()
  })
  it('pide el nombre antes de continuar', async () => {
    const seguir = vi.fn()
    render(<ClienteHost alContinuar={seguir} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Escribe el nombre del cliente.')).toBeInTheDocument()
    expect(seguir).not.toHaveBeenCalled()
  })
})

describe('PasoCondiciones', () => {
  const cliente: DatosCliente = { ...clienteVacio, nombre: 'ANA', identidad: '0801199012345' }
  it('preselecciona cuando hay una sola opción y crea la cotización con la clave del plan', async () => {
    vi.mocked(api.obtenerMonedas).mockResolvedValue([{ codigo: 'L', descripcion: 'LEMPIRAS' }])
    vi.mocked(api.obtenerSucursales).mockResolvedValue([{ codigo: '001', descripcion: 'OFICINA' }])
    vi.mocked(api.obtenerPuntosServicio).mockResolvedValue([{ codigo: '1001', descripcion: 'AGENCIA' }])
    vi.mocked(api.crearCotizacion).mockResolvedValue({ idepol: 490001 })
    const creada = vi.fn()
    render(<PasoCondiciones plan={plan()} cliente={cliente} alCrear={creada} alAtras={vi.fn()} />)
    await screen.findByLabelText('Sucursal')
    await waitFor(() => expect(screen.getByLabelText('Sucursal')).toHaveValue('001'))
    await userEvent.click(screen.getByRole('button', { name: 'Crear y continuar' }))
    await waitFor(() => expect(creada).toHaveBeenCalledWith(490001))
    expect(vi.mocked(api.crearCotizacion).mock.calls[0][0]).toMatchObject({ plan: 'AU01-010-001-T', moneda: 'L', sucursal: '001', puntoServicio: '1001' })
  })
  it('usa la moneda fija del plan sin pedirla', async () => {
    vi.mocked(api.obtenerSucursales).mockResolvedValue([{ codigo: '001', descripcion: 'A' }, { codigo: '002', descripcion: 'B' }])
    vi.mocked(api.obtenerPuntosServicio).mockResolvedValue([{ codigo: '1', descripcion: 'P' }])
    render(<PasoCondiciones plan={plan({ moneda: 'US' })} cliente={cliente} alCrear={vi.fn()} alAtras={vi.fn()} />)
    await screen.findByLabelText('Sucursal')
    expect(screen.queryByLabelText('Moneda')).toBeNull()
    expect(api.obtenerMonedas).not.toHaveBeenCalled()
  })
  it('muestra el error del servidor por campo', async () => {
    vi.mocked(api.obtenerMonedas).mockResolvedValue([{ codigo: 'L', descripcion: 'L' }])
    vi.mocked(api.obtenerSucursales).mockResolvedValue([{ codigo: '001', descripcion: 'A' }])
    vi.mocked(api.obtenerPuntosServicio).mockResolvedValue([{ codigo: '1', descripcion: 'P' }])
    vi.mocked(api.crearCotizacion).mockRejectedValue(new ErrorApi(400, { errors: { puntoServicio: ['Elige un punto de servicio de tu intermediario.'] } }))
    render(<PasoCondiciones plan={plan()} cliente={cliente} alCrear={vi.fn()} alAtras={vi.fn()} />)
    await waitFor(() => expect(screen.getByLabelText('Sucursal')).toHaveValue('001'))
    await userEvent.click(screen.getByRole('button', { name: 'Crear y continuar' }))
    expect((await screen.findAllByText(/punto de servicio de tu intermediario/)).length).toBeGreaterThan(0)
  })
})

describe('DatosParticulares', () => {
  const campos = [
    { id: 'CAMPO1', etiqueta: 'Marca', tipo: 'lista' as const, longitud: 5, decimales: 0, dependientes: ['CAMPO2'], valor: null },
    { id: 'CAMPO2', etiqueta: 'Modelo', tipo: 'lista' as const, longitud: 5, decimales: 0, dependientes: ['CAMPO4'], valor: null },
    { id: 'CAMPO3', etiqueta: 'Placa', tipo: 'texto' as const, longitud: 7, decimales: 0, dependientes: [], valor: null },
    { id: 'CAMPO4', etiqueta: 'Versión', tipo: 'lista' as const, longitud: 5, decimales: 0, dependientes: [], valor: null },
  ]
  const conManejador = () => {
    const ref = createRef<ManejadorDatos>()
    return ref
  }

  it('llega con sus listas, pide las dependientes en lote y autoselecciona si hay una sola opción', async () => {
    vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 1, existe: false, campos, listas: { CAMPO1: [{ codigo: 'TOY', descripcion: 'TOYOTA' }, { codigo: 'HYU', descripcion: 'HYUNDAI' }] } })
    vi.mocked(api.obtenerListasDato).mockImplementation(async (_i, ids, v): Promise<Record<string, Opcion[]>> =>
      ids.includes('CAMPO2') ? { CAMPO2: v.CAMPO1 === 'TOY' ? [{ codigo: 'COR', descripcion: 'COROLLA' }] : [] } : { CAMPO4: [{ codigo: 'XLE', descripcion: 'XLE' }, { codigo: 'LE', descripcion: 'LE' }] })
    render(<ProveedorToast><ProveedorCambios><DatosParticulares idepol={1} certificado={1} existente={false} alGuardar={vi.fn()} /></ProveedorCambios></ProveedorToast>)
    const marca = await screen.findByLabelText('Marca')
    // Modelo depende de Marca: deshabilitado con la explicación.
    expect(screen.getByLabelText('Modelo')).toBeDisabled()
    expect(screen.getByText('Elige primero Marca.')).toBeInTheDocument()
    await userEvent.selectOptions(marca, 'TOY')
    // COROLLA es la única opción: se elige sola y se cargan sus dependientes.
    await waitFor(() => expect(screen.getByLabelText('Modelo')).toHaveValue('COR'))
    expect(await screen.findByRole('option', { name: 'XLE' })).toBeInTheDocument()
    expect(api.obtenerListasDato).toHaveBeenCalledWith(1, ['CAMPO2'], expect.objectContaining({ CAMPO1: 'TOY' }))
    expect(api.obtenerListasDato).toHaveBeenCalledWith(1, ['CAMPO4'], expect.objectContaining({ CAMPO2: 'COR' }))
    expect(api.obtenerDatos).toHaveBeenCalledWith(1, undefined)
  })

  it('avisa el formato al salir del campo', async () => {
    vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 1, existe: false, campos: [{ id: 'CAMPO5', etiqueta: 'Valor', tipo: 'numero', longitud: 4, decimales: 0, dependientes: [], valor: null }] })
    render(<ProveedorCambios><DatosParticulares idepol={1} certificado={1} existente={false} alGuardar={vi.fn()} /></ProveedorCambios>)
    await userEvent.type(await screen.findByLabelText('Valor'), '12.5')
    await userEvent.tab()
    expect(await screen.findByText('Máximo 4 dígitos, sin decimales.')).toBeInTheDocument()
  })

  it('guardar() valida obligatorios sin llamar al servidor y luego muestra los errores del servidor', async () => {
    vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 2, existe: false, campos: [campos[2]] })
    vi.mocked(api.guardarDatos).mockRejectedValue(new ErrorApi(400, { errors: { CAMPO3: ['Placa ya registrada.'] }, referencia: 'ABC123' }))
    const guardado = vi.fn()
    const ref = conManejador()
    render(<ProveedorCambios><DatosParticulares ref={ref} idepol={1} certificado={2} existente={false} alGuardar={guardado} /></ProveedorCambios>)
    await screen.findByLabelText('Placa')
    let ok = true
    await act(async () => { ok = await ref.current!.guardar() })
    expect(ok).toBe(false)
    expect(api.guardarDatos).not.toHaveBeenCalled()
    expect(screen.getByText('Este dato es obligatorio.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Placa'), 'HAA1234')
    await act(async () => { ok = await ref.current!.guardar() })
    expect(ok).toBe(false)
    expect((await screen.findAllByText('Placa ya registrada.')).length).toBeGreaterThanOrEqual(2) // aviso y campo
    expect(screen.getByText('ABC123')).toBeInTheDocument()
    expect(guardado).not.toHaveBeenCalled()
  })

  it('validarCampo replica las reglas del servidor', () => {
    const n = { id: 'CAMPO1', etiqueta: 'x', tipo: 'numero' as const, longitud: 5, decimales: 2, dependientes: [], valor: null }
    expect(validarCampo(n, '12345.12')).toBeNull()
    expect(validarCampo(n, '1,5')).toMatch(/punto/)
    expect(validarCampo(n, '1.123')).toMatch(/2 decimales/)
    expect(validarCampo({ ...n, tipo: 'texto', longitud: 3 }, 'ABCD')).toMatch(/3 caracteres/)
    expect(validarCampo({ ...n, tipo: 'texto' }, 'a;b')).toMatch(/no permitidos/)
  })
})

describe('PasoProducto: cotizaciones en curso', () => {
  it('ofrece retomar solo las que no tienen prima calculada', async () => {
    vi.mocked(api.obtenerAreas).mockResolvedValue([{ codigo: '0001', descripcion: 'AUTOS' }, { codigo: '0002', descripcion: 'PERSONAS' }])
    const c = (idepol: number, primaTotal: number) => ({ idepol, cliente: `CLIENTE ${idepol}`, plan: 'Autos', primaTotal }) as never
    vi.mocked(apiBandeja.listarCotizaciones).mockResolvedValue({ elementos: [c(1, 0), c(2, 500)], total: 2, pagina: 1, tamano: 25 })
    const retomar = vi.fn()
    render(<PasoProducto alElegir={vi.fn()} alRetomar={retomar} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar la cotización 1' }))
    expect(retomar).toHaveBeenCalledWith(1)
    expect(screen.queryByText('CLIENTE 2')).toBeNull()
  })
})
