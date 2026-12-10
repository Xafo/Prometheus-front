import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as auth from '../compartido/api/auth'
import { ProveedorToast } from '../compartido/ui'
import { SelectorIntermediario } from './SelectorIntermediario'

const recargar = vi.fn(async () => {})
vi.mock('./Sesion', () => ({ useSesion: () => ({ recargar, estado: { fase: 'cargando' }, salir: vi.fn() }) }))
vi.mock('../compartido/api/auth', async orig => ({ ...(await orig<typeof auth>()), obtenerIntermediarios: vi.fn(), elegirIntermediario: vi.fn() }))

const pintar = () => render(<ProveedorToast><SelectorIntermediario /></ProveedorToast>)

describe('SelectorIntermediario', () => {
  beforeEach(() => vi.clearAllMocks())

  it('con un solo intermediario lo muestra fijo, sin selector', async () => {
    vi.mocked(auth.obtenerIntermediarios).mockResolvedValue({ actual: '000268', opciones: [{ codigo: '000268', nombre: 'OMERHSA' }] })
    pintar()
    expect(await screen.findByText('OMERHSA')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('con varios deja elegir y recarga la sesión', async () => {
    vi.mocked(auth.obtenerIntermediarios).mockResolvedValue({ actual: '1001', opciones: [{ codigo: '1001', nombre: 'Seguros del Valle' }, { codigo: '000268', nombre: 'OMERHSA' }] })
    vi.mocked(auth.elegirIntermediario).mockResolvedValue({ codigo: '000268', nombre: 'OMERHSA' })
    pintar()
    const sel = await screen.findByRole('combobox', { name: /intermediario/i })
    expect(sel).toHaveValue('1001')
    await userEvent.selectOptions(sel, '000268')
    expect(auth.elegirIntermediario).toHaveBeenCalledWith('000268')
    expect(recargar).toHaveBeenCalled()
    expect(sel).toHaveValue('000268')
  })

  it('si el servidor rechaza el cambio muestra el error', async () => {
    vi.mocked(auth.obtenerIntermediarios).mockResolvedValue({ actual: '1001', opciones: [{ codigo: '1001', nombre: 'A' }, { codigo: '1002', nombre: 'B' }] })
    vi.mocked(auth.elegirIntermediario).mockRejectedValue(new TypeError('fallo de red'))
    pintar()
    await userEvent.selectOptions(await screen.findByRole('combobox'), '1002')
    expect(await screen.findByText(/Error de conexión/)).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue('1001')
  })
})
