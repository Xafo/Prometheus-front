import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AvisoError, ProveedorCambios, ProveedorToast } from '../../../../compartido/ui'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { leerError } from './errores'
import Cotizador from './Cotizador'
import type { DetalleCotizador } from './tipos'

vi.mock('./api', () => ({
  obtenerAreas: vi.fn(), obtenerPlanes: vi.fn(), obtenerDetalle: vi.fn(), obtenerDatos: vi.fn(), obtenerListaDato: vi.fn(),
  obtenerFormasPago: vi.fn(), obtenerCoberturas: vi.fn(), guardarDatos: vi.fn(), obtenerListasDato: vi.fn(),
}))
import * as api from './api'
vi.mock('../bandeja/api', () => ({ listarCotizaciones: vi.fn() }))
import * as apiBandeja from '../bandeja/api'

const detalle: DetalleCotizador = {
  cotizacion: { idepol: 700, plan: 'Hogar Seguro', cliente: 'ANA PRUEBA', codMoneda: 'L' } as DetalleCotizador['cotizacion'],
  plan: { producto: 'SMH1', plan: '031', revision: '000', moneda: 'L' },
  reglas: { ubicacion: false, inventario: false, equipo: false, maximoCertificados: 1, permiteAgregarCertificados: false },
  certificados: [{ numero: 1 }],
  prima: { calculada: false, moneda: 'L', neta: 0, gastos: 0, recargos: 0, impuesto: 0, total: 0 },
}

function Ubicacion() { const l = useLocation(); return <output data-testid="url">{l.pathname + l.search}</output> }

const montar = (url: string) => render(
  <MemoryRouter initialEntries={[url]}>
    <ProveedorToast><ProveedorCambios>
      <Routes>
        <Route path="/intermediario/cotizaciones/cotizador" element={<><Cotizador /><Ubicacion /></>} />
        <Route path="/intermediario/cotizaciones/bandeja" element={<><p>Bandeja</p><Ubicacion /></>} />
      </Routes>
    </ProveedorCambios></ProveedorToast>
  </MemoryRouter>,
)

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(apiBandeja.listarCotizaciones).mockResolvedValue({ elementos: [], total: 0, pagina: 1, tamano: 25 })
  vi.mocked(api.obtenerAreas).mockResolvedValue([])
  vi.mocked(api.obtenerDetalle).mockResolvedValue(detalle)
  vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 1, existe: true, campos: [] })
  vi.mocked(api.obtenerFormasPago).mockResolvedValue([])
})

describe('Navegación del cotizador', () => {
  it('el paso viene de la URL y los pasos ya fijados explican por qué', async () => {
    montar('/intermediario/cotizaciones/cotizador?idepol=700&paso=cotizacion')
    expect(await screen.findByRole('heading', { name: 'Cotización 700' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cotización', level: 2 })).toBeInTheDocument()
    expect(screen.getAllByTitle(/crea una nueva cotización/)).toHaveLength(3)
  })

  it('«Guardar y salir» lleva a la bandeja y «Nueva cotización» reinicia el asistente', async () => {
    const u = userEvent.setup()
    montar('/intermediario/cotizaciones/cotizador?idepol=700&paso=datos')
    await u.click(await screen.findByRole('button', { name: /Nueva cotización/ }))
    expect(await screen.findByRole('heading', { name: 'Nueva cotización' })).toBeInTheDocument()
    expect(screen.getByTestId('url').textContent).toBe('/intermediario/cotizaciones/cotizador')

    montar('/intermediario/cotizaciones/cotizador?idepol=700&paso=datos')
    await u.click((await screen.findAllByRole('button', { name: 'Guardar y salir' }))[0])
    expect(await screen.findByText('Bandeja')).toBeInTheDocument()
  })

  it('un error al abrir la cotización muestra referencia y Reintentar', async () => {
    const u = userEvent.setup()
    vi.mocked(api.obtenerDetalle).mockRejectedValueOnce(new ErrorApi(503, { title: 'El sistema de pólizas no respondió.', referencia: 'Q1W2E3' }))
    montar('/intermediario/cotizaciones/cotizador?idepol=700')
    expect(await screen.findByText('Error de conexión, valide su internet e intente de nuevo.')).toBeInTheDocument()
    expect(screen.getByText('Q1W2E3')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(screen.queryByText('Q1W2E3')).not.toBeInTheDocument())
  })
})

describe('Paso Datos particulares', () => {
  it('«Siguiente» guarda lo escrito y avanza a la cotización', async () => {
    const u = userEvent.setup()
    const campo = { id: 'CAMPO1', etiqueta: 'Placa', tipo: 'texto' as const, longitud: 7, decimales: 0, dependientes: [], valor: null }
    vi.mocked(api.obtenerDetalle).mockResolvedValue({ ...detalle, certificados: [] })
    vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 1, existe: false, campos: [campo] })
    vi.mocked(api.guardarDatos).mockResolvedValue({ certificado: 1, existe: true, campos: [{ ...campo, valor: 'HAA1234' }] })
    montar('/intermediario/cotizaciones/cotizador?idepol=700&paso=datos')
    expect(await screen.findByRole('heading', { name: 'Datos particulares', level: 2 })).toBeInTheDocument()
    await u.type(await screen.findByLabelText('Placa'), 'HAA1234')
    await u.click(screen.getByRole('button', { name: /Siguiente/ }))
    await waitFor(() => expect(screen.getByTestId('url').textContent).toContain('paso=cotizacion'))
    expect(api.guardarDatos).toHaveBeenCalledWith(700, 1, { CAMPO1: 'HAA1234' })
  })

  it('con datos incompletos no avanza y marca el campo', async () => {
    const u = userEvent.setup()
    const campo = { id: 'CAMPO1', etiqueta: 'Placa', tipo: 'texto' as const, longitud: 7, decimales: 0, dependientes: [], valor: null }
    vi.mocked(api.obtenerDetalle).mockResolvedValue({ ...detalle, certificados: [] })
    vi.mocked(api.obtenerDatos).mockResolvedValue({ certificado: 1, existe: false, campos: [campo] })
    montar('/intermediario/cotizaciones/cotizador?idepol=700&paso=datos')
    await screen.findByLabelText('Placa')
    await u.click(screen.getByRole('button', { name: /Siguiente/ }))
    expect(await screen.findByText('Este dato es obligatorio.')).toBeInTheDocument()
    expect(screen.getByTestId('url').textContent).toContain('paso=datos')
    expect(api.guardarDatos).not.toHaveBeenCalled()
  })
})

describe('AvisoError', () => {
  it('no ofrece reintentar un error de negocio', () => {
    render(<AvisoError error={leerError(new ErrorApi(422, { title: 'La suma excede el máximo.' }))} alReintentar={() => {}} />)
    expect(screen.getByText('La suma excede el máximo.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })
})
