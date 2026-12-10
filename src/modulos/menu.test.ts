import { describe, expect, it } from 'vitest'
import { construirMenu, contieneRuta, hojas, iconoGrupo, pantallaPermitida, primeraRuta, tipoOracion } from './menu'
import { iniciales } from '../app/Layout'
import type { OpcionMenu } from '../compartido/api/auth'
import type { ManifiestoModulo } from './tipos'

const manifiesto = {
  perfil: 'INTERMEDIARIO',
  nombre: 'Cotizaciones',
  pantallas: [
    { urlLegado: 'CotizadorDinamico/Bandeja.aspx', ruta: '/b', componente: null as never },
    { urlLegado: 'CotizadorDinamico/CotizadorDinamico.aspx', ruta: '/c', componente: null as never, etiqueta: 'Cotizador', icono: 'cotizar', accionPrincipal: 'Nueva cotización' },
  ],
} satisfies ManifiestoModulo

const o = (id: number, descripcion: string, padre: number, url: string | null): OpcionMenu => ({ id, descripcion, padre, url, icono: null })

describe('construirMenu', () => {
  const opciones = [
    o(10, 'Cotizador', 0, null),
    o(11, 'Bandeja', 10, 'CotizadorDinamico/Bandeja.aspx'),
    o(12, 'Cotizaciones', 10, 'CotizadorDinamico/CotizadorDinamico.aspx'),
    o(20, 'Emisión', 0, null),
    o(21, 'Emisión de autos', 20, 'EmisoAutos/Emision.aspx'),
  ]

  it('conserva las hojas migradas y las enlaza a su ruta nueva', () => {
    const menu = construirMenu(opciones, [manifiesto])
    expect(menu).toHaveLength(1)
    expect(menu[0].hijos.map(h => h.ruta)).toEqual(['/b', '/c'])
  })

  it('oculta las opciones no migradas y los grupos que quedan vacíos', () => {
    const menu = construirMenu(opciones, [manifiesto])
    expect(menu.some(n => n.descripcion === 'Emisión')).toBe(false)
  })

  it('respeta los permisos: si el servidor no envía la opción, no aparece', () => {
    const sinBandeja = opciones.filter(x => x.id !== 11)
    const menu = construirMenu(sinBandeja, [manifiesto])
    expect(menu[0].hijos.map(h => h.ruta)).toEqual(['/c'])
  })

  it('compara las URL sin distinguir mayúsculas', () => {
    const menu = construirMenu([o(1, 'G', 0, null), o(2, 'B', 1, 'cotizadordinamico/bandeja.ASPX')], [manifiesto])
    expect(menu[0].hijos[0].ruta).toBe('/b')
  })

  it('primeraRuta devuelve la primera pantalla disponible', () => {
    expect(primeraRuta(construirMenu(opciones, [manifiesto]))).toBe('/b')
    expect(primeraRuta([])).toBeNull()
  })
})

describe('presentación del menú', () => {
  const opciones = [o(10, 'COTIZADOR', 0, null), o(11, 'BANDEJA', 10, 'CotizadorDinamico/Bandeja.aspx'), o(12, 'Cotizaciones', 10, 'CotizadorDinamico/CotizadorDinamico.aspx')]
  it('usa la etiqueta y el ícono del manifiesto; si no hay, el texto de Oracle en tipo oración', () => {
    const menu = construirMenu(opciones, [manifiesto])
    expect(menu[0].descripcion).toBe('Cotizador')
    expect(menu[0].simbolo).toBe('cotizar') // ícono del grupo según su título
    const [bandeja, cotizador] = hojas(menu)
    expect(bandeja.descripcion).toBe('Bandeja')
    expect(cotizador).toMatchObject({ descripcion: 'Cotizador', simbolo: 'cotizar', accionPrincipal: 'Nueva cotización' })
  })
  it('tipoOracion e iniciales', () => {
    expect(tipoOracion('MIS COTIZACIONES')).toBe('Mis cotizaciones')
    expect(tipoOracion('Bandeja de Cotizaciones')).toBe('Bandeja de Cotizaciones')
    expect(iniciales('Ana María Demo')).toBe('AD')
    expect(iniciales('Ana')).toBe('A')
    expect(iniciales('  ')).toBe('?')
  })
})

describe('pantallas propias del portal (D-23)', () => {
  const propio = {
    perfil: 'PORTAL',
    nombre: 'Cotizador público',
    pantallas: [
      { ruta: '/cp', grupo: 'Cotizador público', etiqueta: 'Cotizar', icono: 'calculadora', componente: null as never },
      { ruta: '/cp/mant', grupo: 'Cotizador público', etiqueta: 'Mantenimiento', icono: 'ajustes', permiso: 'cp.admin', componente: null as never },
    ],
  } satisfies ManifiestoModulo
  const opciones = [o(10, 'Cotizador', 0, null), o(11, 'Bandeja', 10, 'CotizadorDinamico/Bandeja.aspx')]

  it('aparecen al final, en su grupo, aunque Oracle no las envíe', () => {
    const menu = construirMenu(opciones, [manifiesto, propio])
    expect(menu.map(n => n.descripcion)).toEqual(['Cotizador', 'Cotizador público'])
    expect(menu[1].hijos.map(h => [h.descripcion, h.ruta, h.simbolo])).toEqual([['Cotizar', '/cp', 'calculadora']])
    expect(menu[1].id).toBeLessThan(0)
  })

  it('las que piden permiso solo aparecen si la sesión lo trae', () => {
    const menu = construirMenu(opciones, [propio], ['cp.admin'])
    expect(hojas(menu).map(h => h.ruta)).toEqual(['/cp', '/cp/mant'])
  })

  it('pantallaPermitida: migradas según Oracle, propias según permiso', () => {
    const [bandeja, cotizador] = manifiesto.pantallas
    expect(pantallaPermitida(bandeja, opciones, [])).toBe(true)
    expect(pantallaPermitida(cotizador, opciones, [])).toBe(false)
    expect(pantallaPermitida(propio.pantallas[0], [], [])).toBe(true)
    expect(pantallaPermitida(propio.pantallas[1], [], [])).toBe(false)
    expect(pantallaPermitida(propio.pantallas[1], [], ['cp.admin'])).toBe(true)
  })
})

describe('submenús y opciones sueltas', () => {
  const status = {
    perfil: 'PORTAL', nombre: 'Gestiones',
    pantallas: [{ ruta: '/mi-status', enRaiz: true, etiqueta: 'Mi Status', icono: 'estado', componente: null as never }],
  } satisfies ManifiestoModulo
  const publico = {
    perfil: 'PORTAL', nombre: 'Cotizador público',
    pantallas: [{ ruta: '/cp', grupo: 'Cotizador público', etiqueta: 'Cotizar', etiquetaInicio: 'Cotizador público', componente: null as never }],
  } satisfies ManifiestoModulo
  const opciones = [o(10, 'COTIZADOR', 0, null), o(11, 'Bandeja', 10, 'CotizadorDinamico/Bandeja.aspx')]

  it('las pantallas «enRaiz» van sueltas al principio; los grupos propios, al final', () => {
    const menu = construirMenu(opciones, [manifiesto, status, publico])
    expect(menu.map(n => n.descripcion)).toEqual(['Mi Status', 'Cotizador', 'Cotizador público'])
    expect(menu[0]).toMatchObject({ ruta: '/mi-status', simbolo: 'estado', hijos: [] })
    expect(menu[2].hijos[0].etiquetaInicio).toBe('Cotizador público')
  })

  it('cada grupo principal tiene su ícono', () => {
    expect(iconoGrupo('Cotizador')).toBe('cotizar')
    expect(iconoGrupo('Emisión')).toBe('escudo')
    expect(iconoGrupo('Cotizador público')).toBe('calculadora')
    expect(iconoGrupo('Otros')).toBe('carpeta')
  })

  it('contieneRuta encuentra la pantalla dentro de su grupo', () => {
    const menu = construirMenu(opciones, [manifiesto])
    expect(contieneRuta(menu[0], '/b')).toBe(true)
    expect(contieneRuta(menu[0], '/otra')).toBe(false)
  })
})
