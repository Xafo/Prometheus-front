import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorToast } from '../../../../compartido/ui'
import Bandeja from './Bandeja'
import type { Cotizacion } from './tipos'

vi.mock('./api', () => ({
  listarCotizaciones: vi.fn(),
  obtenerOpciones: vi.fn(),
  obtenerCotizacion: vi.fn(),
  exportarExcel: vi.fn(),
  descargarPdf: vi.fn(),
  enviarPorCorreo: vi.fn(),
}))
import * as api from './api'

const cot = (idepol: number, extra: Partial<Cotizacion> = {}): Cotizacion => ({
  idepol, fechaIngreso: '2026-03-10T10:00:00', codProd: 'AU01', codPlan: '010', revPlan: '001', plan: 'Autos Full', cliente: `CLIENTE ${idepol}`,
  documento: '0801-1990-12345', moneda: 'Lempiras', codMoneda: 'L', primaNeta: 1000, gastosEmision: 30, recargos: 0, impuesto: 154.5, primaTotal: 1184.5,
  etapa: 'N/A', gestion: 0, agente: 'AGENTE', codInter: '1', sucursal: 'OFICINA', puntoServicio: '1001', descPuntoServicio: 'AGENCIA', telefono: '', celular: '9999-9999',
  email: 'cliente@ejemplo.hn', direccion: 'COLONIA X', usuarioCreador: 'INTER.DEMO', usuarioMod: '', fechaMod: null, area: '0001', ...extra,
})

const pagina = (n: number) => ({ elementos: Array.from({ length: n }, (_, i) => cot(100 + i)), total: n, pagina: 1, tamano: 25 })

function montar(url = '/b') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ProveedorToast><Bandeja /></ProveedorToast>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(api.obtenerOpciones).mockResolvedValue({ planes: [{ codProd: 'AU01', codPlan: '010', plan: 'Autos Full' }], puntosServicio: [] })
})

describe('Bandeja', () => {
  it('muestra las cotizaciones en una tabla con su prima y etapa', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue(pagina(3))
    montar()
    expect(await screen.findByText('CLIENTE 100')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(4) // encabezado + 3
    expect(screen.getAllByText('L 1,184.50').length).toBe(3)
    expect(screen.getAllByText('Cotizada').length).toBe(3)
    expect(screen.getByText('1–3 de 3')).toBeInTheDocument()
  })

  it('pide la consulta sin mandar usuario y con el rango por defecto', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue(pagina(1))
    montar()
    await screen.findByText('CLIENTE 100')
    const f = vi.mocked(api.listarCotizaciones).mock.calls[0][0]
    expect(f.preset).toBe('30')
    expect(f.pagina).toBe(1)
    expect(JSON.stringify(f).toLowerCase()).not.toContain('usuario')
  })

  it('sin resultados muestra el estado vacío', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue({ elementos: [], total: 0, pagina: 1, tamano: 25 })
    montar()
    expect(await screen.findByText(/Aún no tienes cotizaciones/)).toBeInTheDocument()
  })

  it('sin resultados con filtros ofrece limpiarlos', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue({ elementos: [], total: 0, pagina: 1, tamano: 25 })
    montar('/b?q=zzz')
    expect(await screen.findByText('No hay cotizaciones con estos filtros')).toBeInTheDocument()
  })

  it('si falla la carga muestra el error y permite reintentar', async () => {
    vi.mocked(api.listarCotizaciones).mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(pagina(1))
    montar()
    expect(await screen.findByText(/Error de conexión/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('CLIENTE 100')).toBeInTheDocument()
  })

  it('abre el detalle de una cotización', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue(pagina(2))
    montar()
    await userEvent.click(await screen.findByRole('button', { name: '100' }))
    const panel = await screen.findByRole('dialog', { name: /Detalle de la cotización 100/ })
    expect(within(panel).getByText('Prima neta')).toBeInTheDocument()
    expect(within(panel).getByText('cliente@ejemplo.hn')).toBeInTheDocument()
  })

  it('el correo viene precargado y se envía', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue(pagina(1))
    vi.mocked(api.enviarPorCorreo).mockResolvedValue({ enviado: true })
    montar()
    await screen.findByText('CLIENTE 100')
    await userEvent.click(screen.getByRole('button', { name: /Acciones de la cotización 100/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Enviar por correo' }))
    const campo = await screen.findByLabelText('Correo del destinatario')
    expect(campo).toHaveValue('cliente@ejemplo.hn')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'malo')
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled()
    await userEvent.clear(campo)
    await userEvent.type(campo, 'nuevo@ejemplo.hn')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(api.enviarPorCorreo).toHaveBeenCalledWith(100, 'nuevo@ejemplo.hn'))
    expect(await screen.findByText(/enviada a nuevo@ejemplo.hn/)).toBeInTheDocument()
  })

  it('ordenar por una columna vuelve a consultar con ese orden', async () => {
    vi.mocked(api.listarCotizaciones).mockResolvedValue(pagina(2))
    montar()
    await screen.findByText('CLIENTE 100')
    await userEvent.click(screen.getByRole('button', { name: /Prima total/ }))
    await waitFor(() => {
      const ultima = vi.mocked(api.listarCotizaciones).mock.calls.at(-1)![0]
      expect(ultima.orden).toBe('primaTotal')
    })
  })
})
