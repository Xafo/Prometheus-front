import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seccionesInicio } from '../../../app/Inicio'
import type { NodoMenu } from '../../menu'
import { BuscadorStatus, numeroValido } from './BuscadorStatus'
import MiStatus from './MiStatus'
import type { EstadoGestion, MovimientoGestion } from './tipos'

vi.mock('./api', () => ({ buscarGestiones: vi.fn(), obtenerGestion: vi.fn() }))
import * as api from './api'

const g: EstadoGestion = {
  gestion: 25841, solicitud: 70412, codProceso: 41, proceso: 'MEJORAS DESDE SEGUROS ONLINE', tipoGestion: 'Autos', descripcion: '', codEtapa: 2,
  etapa: 'REVISIÓN TÉCNICA', etapaDescripcion: 'Suscripción revisa los datos de la solicitud.', estadoEtapa: 'EN PROCESO',
  estado: 'ABIERTA', avance: 33, fechaRegistro: '2026-12-01T09:00:00', fechaAsignacion: '2026-12-02T10:00:00', fechaFin: null,
}

const montar = (ui: React.ReactElement, url = '/') => render(<MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter>)

beforeEach(() => vi.resetAllMocks())

describe('Buscador de Mi Status', () => {
  it('muestra la etapa, su nombre y su descripción', async () => {
    vi.mocked(api.buscarGestiones).mockResolvedValue([g])
    const u = userEvent.setup()
    montar(<BuscadorStatus enInicio />)
    await u.type(screen.getByLabelText(/gestión o de solicitud/), '25 841')
    await u.click(screen.getByRole('button', { name: /Buscar/ }))
    expect(api.buscarGestiones).toHaveBeenCalledWith('25841')
    expect(await screen.findByText('Área actual')).toBeInTheDocument()
    expect(screen.queryByText(/Etapa 2/)).not.toBeInTheDocument()
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Revisión técnica' })).toBeInTheDocument()
    expect(screen.getByText(/Suscripción revisa/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ver recorrido/ })).toHaveAttribute('href', '/mi-status?gestion=25841')
  })

  it('valida el número antes de buscar', async () => {
    const u = userEvent.setup()
    montar(<BuscadorStatus />)
    await u.type(screen.getByLabelText(/gestión o de solicitud/), 'abc')
    await u.click(screen.getByRole('button', { name: /Buscar/ }))
    expect(await screen.findByText(/solo números/)).toBeInTheDocument()
    expect(api.buscarGestiones).not.toHaveBeenCalled()
    expect(numeroValido('#25841')).toBe(true)
    expect(numeroValido('12-3')).toBe(false)
  })

  it('sin resultados lo dice claramente', async () => {
    vi.mocked(api.buscarGestiones).mockResolvedValue([])
    const u = userEvent.setup()
    montar(<BuscadorStatus />)
    await u.type(screen.getByLabelText(/gestión o de solicitud/), '999')
    await u.click(screen.getByRole('button', { name: /Buscar/ }))
    expect(await screen.findByText(/No encontramos ninguna gestión ni solicitud con el número/)).toBeInTheDocument()
  })
})

describe('Pantalla Mi Status', () => {
  it('busca por número y abre el recorrido, sin lista de gestiones propias', async () => {
    vi.mocked(api.buscarGestiones).mockResolvedValue([g])
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: g, historial: [
      { correlativo: 1, codEtapa: 1, etapa: 'Recepción', etapaDescripcion: '', estadoEtapa: 'COMPLETADA', fechaAsignacion: '2026-12-01T09:00:00', fechaFin: '2026-12-02T10:00:00' },
      { correlativo: 2, codEtapa: 2, etapa: 'Revisión técnica', etapaDescripcion: '', estadoEtapa: 'EN PROCESO', fechaAsignacion: '2026-12-02T10:00:00', fechaFin: null },
    ] })
    const u = userEvent.setup()
    montar(<MiStatus />, '/mi-status')
    expect(screen.queryByText(/recientes/i)).not.toBeInTheDocument()
    await u.type(screen.getByLabelText(/gestión o de solicitud/), '25841')
    await u.click(screen.getByRole('button', { name: /Buscar/ }))
    expect(await screen.findByText('Aquí va')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: /Recorrido de la gestión 25841/ }).children).toHaveLength(2)
    expect(api.obtenerGestion).toHaveBeenCalledTimes(1)
  })

  it('desde el inicio (?gestion=N) muestra la gestión con su recorrido', async () => {
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: g, historial: [] })
    montar(<MiStatus />, '/mi-status?gestion=25841')
    expect(await screen.findByRole('region', { name: 'Gestión 25841' })).toBeInTheDocument()
    expect(api.obtenerGestion).toHaveBeenCalledWith(25841)
  })
})

const mov = (correlativo: number, codEtapa: number, etapa: string, ini: string, fin: string | null): MovimientoGestion => ({
  correlativo, codEtapa, etapa, etapaDescripcion: '', estadoEtapa: fin ? 'COMPLETADA' : 'EN PROCESO', fechaAsignacion: ini, fechaFin: fin,
})
const emision: EstadoGestion = {
  ...g, gestion: 25999, solicitud: 70999, codProceso: 2, proceso: 'EMISIÓN DE PÓLIZAS', tipoGestion: 'AUTOS', codEtapa: 14, etapa: 'CLIENTE',
  etapaDescripcion: 'Se espera una respuesta del cliente.', fechaAsignacion: '2026-12-02T10:00:00',
}

describe('Vista de una gestión', () => {
  it('una emisión detenida en una etapa lateral muestra la pista de hitos y dónde está detenida', async () => {
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: emision, historial: [
      mov(1, 12, 'RECEPTORIA', '2026-12-01T09:00:00', '2026-12-01T10:00:00'),
      mov(2, 13, 'COMERCIAL', '2026-12-01T10:00:00', '2026-12-01T12:00:00'),
      mov(3, 15, 'ANÁLISIS', '2026-12-01T12:00:00', '2026-12-02T10:00:00'),
      mov(4, 14, 'CLIENTE', '2026-12-02T10:00:00', null),
    ] })
    montar(<MiStatus />, '/mi-status?gestion=25999')
    const pista = await screen.findByRole('list', { name: 'Avance de la emisión' })
    const actual = Array.from(pista.children).filter(li => li.getAttribute('aria-current') === 'step')
    expect(actual).toHaveLength(1)
    expect(actual[0]).toHaveTextContent('Análisis')
    expect(screen.getByText(/Detenida en:/)).toHaveTextContent('Detenida en: Cliente')
    expect(screen.getByRole('heading', { name: 'Cliente' })).toBeInTheDocument()
    const fases = screen.getByRole('list', { name: 'Fase de la gestión' })
    expect(fases.querySelector('[aria-current="step"]')).toHaveTextContent('En trámite')
  })

  it('una mejora no muestra la pista de emisión', async () => {
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: g, historial: [mov(1, 264, 'COMERCIAL', '2026-12-01T09:00:00', null)] })
    montar(<MiStatus />, '/mi-status?gestion=25841')
    expect(await screen.findByRole('heading', { name: 'Por dónde ha pasado' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Avance de la emisión' })).not.toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Fase de la gestión' }).querySelector('[aria-current="step"]')).toHaveTextContent('Recibida')
  })

  it('una gestión rechazada marca la última fase como detenida', async () => {
    const rechazada = { ...emision, estado: 'RECHAZADA', fechaFin: '2026-12-03T10:00:00', codEtapa: 15, etapa: 'ANÁLISIS' }
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: rechazada, historial: [mov(1, 15, 'ANÁLISIS', '2026-12-01T09:00:00', '2026-12-03T10:00:00')] })
    montar(<MiStatus />, '/mi-status?gestion=25999')
    const fases = await screen.findByRole('list', { name: 'Fase de la gestión' })
    expect(fases.querySelector('[aria-current="step"]')).toHaveTextContent('Detenida')
    expect(screen.getByText(/Terminó el 03\/12\/2026/)).toBeInTheDocument()
  })

  it('el recorrido agrupa lo consecutivo y avisa de las vueltas', async () => {
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: emision, historial: [
      mov(1, 13, 'COMERCIAL', '2026-12-01T09:00:00', '2026-12-01T10:00:00'),
      mov(2, 13, 'COMERCIAL', '2026-12-01T10:00:00', '2026-12-01T11:00:00'),
      mov(3, 15, 'ANÁLISIS', '2026-12-01T11:00:00', '2026-12-02T11:00:00'),
      mov(4, 13, 'COMERCIAL', '2026-12-02T11:00:00', '2026-12-03T11:00:00'),
      mov(5, 15, 'ANÁLISIS', '2026-12-03T11:00:00', null),
    ] })
    montar(<MiStatus />, '/mi-status?gestion=25999')
    const lista = await screen.findByRole('list', { name: /Recorrido de la gestión 25999/ })
    expect(lista.children).toHaveLength(4)
    expect(screen.getAllByText('2.ª vez en esta área')).toHaveLength(2)
    expect(screen.getByText(/del 01\/12\/2026 al 01\/12\/2026/)).toBeInTheDocument()
    expect(screen.queryByText(/Etapa \d+/)).not.toBeInTheDocument()
  })

  it('con más de 6 pasos muestra los 2 primeros, un botón y los 3 últimos', async () => {
    const cods = [12, 13, 15, 13, 15, 17, 15, 19, 222, 20]
    const historial = cods.map((c, i) => mov(i + 1, c, `ETAPA ${c}`, `2026-11-${String(10 + i).padStart(2, '0')}T09:00:00`, i === cods.length - 1 ? null : `2026-11-${String(11 + i).padStart(2, '0')}T09:00:00`))
    vi.mocked(api.obtenerGestion).mockResolvedValue({ gestion: emision, historial })
    const u = userEvent.setup()
    montar(<MiStatus />, '/mi-status?gestion=25999')
    const lista = await screen.findByRole('list', { name: /Recorrido de la gestión 25999/ })
    expect(lista.children).toHaveLength(6) // 2 + botón + 3
    const boton = screen.getByRole('button', { name: 'Ver 5 pasos más' })
    await u.click(boton)
    expect(screen.getByRole('list', { name: /Recorrido de la gestión 25999/ }).children).toHaveLength(10)
    expect(screen.queryByRole('button', { name: /pasos más/ })).not.toBeInTheDocument()
  })
})

describe('Secciones del inicio', () => {
  it('agrupa las tarjetas por sección y deja fuera Mi Status', () => {
    const hoja = (id: number, descripcion: string, ruta: string): NodoMenu => ({ id, descripcion, ruta, icono: null, hijos: [], simbolo: 'carpeta' })
    const menu: NodoMenu[] = [
      hoja(-1, 'Mi Status', '/mi-status'),
      { id: 10, descripcion: 'Cotizador', ruta: null, icono: null, simbolo: 'cotizar', hijos: [hoja(11, 'Cotizador', '/c')] },
      { id: -9, descripcion: 'Cotizador público', ruta: null, icono: null, simbolo: 'calculadora', hijos: [hoja(-2, 'Cotizar', '/cp')] },
    ]
    expect(seccionesInicio(menu).map(s => [s.titulo, s.accesos.map(a => a.ruta)])).toEqual([['Cotizador', ['/c']], ['Cotizador público', ['/cp']]])
  })
})
