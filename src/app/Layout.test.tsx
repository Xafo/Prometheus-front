import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorCambios, ProveedorToast } from '../compartido/ui'
import type { NodoMenu } from '../modulos/menu'
import { Layout } from './Layout'

vi.mock('./Sesion', () => ({
  useSesion: () => ({
    estado: { fase: 'activa', sesion: { usuario: 'U', nombre: 'Ana Demo', codIntermediario: '1001', nombreIntermediario: 'Valle', ultimaConexion: null, minutosExpiracion: 20 }, menu: [] },
    salir: vi.fn(), recargar: vi.fn(),
  }),
}))

vi.mock('../compartido/api/auth', async orig => ({
  ...(await orig<typeof import('../compartido/api/auth')>()),
  obtenerIntermediarios: vi.fn(async () => ({
    actual: '1001',
    opciones: [{ codigo: '1001', nombre: 'Valle' }, { codigo: '1002', nombre: 'Norte' }],
  })),
}))

const h = (id: number, descripcion: string, ruta: string): NodoMenu => ({ id, descripcion, ruta, icono: null, hijos: [], simbolo: 'carpeta' })
const g = (id: number, descripcion: string, hijos: NodoMenu[]): NodoMenu => ({ id, descripcion, ruta: null, icono: null, hijos, simbolo: 'carpeta' })
const menu = [
  h(-1, 'Mi Status', '/mi-status'),
  g(10, 'Cotizador', [h(11, 'Bandeja de cotizaciones', '/b'), h(12, 'Cotizador', '/c')]),
  g(-5, 'Cotizador público', [h(-2, 'Cotizar', '/cp')]),
]

const montar = (url: string) => render(
  <MemoryRouter initialEntries={[url]}>
    <ProveedorToast><ProveedorCambios>
      <Routes><Route element={<Layout menu={menu} />}><Route path="*" element={<p>contenido</p>} /></Route></Routes>
    </ProveedorCambios></ProveedorToast>
  </MemoryRouter>,
)

describe('Menú lateral con submenús', () => {
  beforeEach(() => localStorage.clear())

  it('abre solo el grupo de la pantalla actual; las opciones sueltas siempre se ven', () => {
    montar('/b')
    const nav = screen.getByRole('navigation', { name: 'Menú principal' })
    expect(within(nav).getByRole('link', { name: 'Mi Status' })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: 'Cotizador' })).toHaveAttribute('aria-expanded', 'true')
    expect(within(nav).getByRole('link', { name: 'Bandeja de cotizaciones' })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: 'Cotizador público' })).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Cotizar' })).not.toBeInTheDocument()
  })

  it('ubica el selector de intermediario en la barra del inicio', async () => {
    montar('/')
    const barra = screen.getByRole('banner')
    expect(await within(barra).findByRole('combobox', { name: 'Intermediario activo' })).toHaveValue('1001')
    expect(within(screen.getByRole('main')).queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('el usuario despliega y contrae; se recuerda al volver', async () => {
    const u = userEvent.setup()
    const { unmount } = montar('/')
    await u.click(screen.getByRole('button', { name: 'Cotizador público' }))
    expect(screen.getByRole('link', { name: 'Cotizar' })).toBeInTheDocument()
    unmount()
    montar('/')
    await screen.findByRole('combobox', { name: 'Intermediario activo' })
    expect(screen.getByRole('button', { name: 'Cotizador público' })).toHaveAttribute('aria-expanded', 'true')
  })
})
