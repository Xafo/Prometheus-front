import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Icono, useCambios } from '../compartido/ui'
import { contieneRuta, hojas, type NodoMenu } from '../modulos/menu'
import { AvisoVencimiento } from './AvisoVencimiento'
import { SelectorIntermediario } from './SelectorIntermediario'
import { useSesion } from './Sesion'

const CLAVE_PLEGADO = 'portal.menu.plegado'
const leerPlegado = () => { try { return localStorage.getItem(CLAVE_PLEGADO) === '1' } catch { return false } }
const guardarPlegado = (v: boolean) => { try { localStorage.setItem(CLAVE_PLEGADO, v ? '1' : '0') } catch { /* sin almacenamiento: solo dura la sesión */ } }

/** Grupos del menú abiertos o cerrados por el usuario (por título). Sin dato, se abre solo el de la pantalla actual. */
type EstadoGrupos = Record<string, boolean>
const CLAVE_GRUPOS = 'portal.menu.grupos'
const leerGrupos = (): EstadoGrupos => { try { return JSON.parse(localStorage.getItem(CLAVE_GRUPOS) ?? '{}') as EstadoGrupos } catch { return {} } }
const guardarGrupos = (g: EstadoGrupos) => { try { localStorage.setItem(CLAVE_GRUPOS, JSON.stringify(g)) } catch { /* solo dura la sesión */ } }

type PropsOpcion = { nodo: NodoMenu; plegado: boolean; alNavegar: (ruta: string) => void; ruta: string; grupos: EstadoGrupos; alternar: (titulo: string, abierto: boolean) => void }

/** «Ana María Demo» → «AD». */
export function iniciales(nombre: string): string {
  const p = nombre.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?'
}

function Opcion({ nodo, plegado, alNavegar, ruta: actual, grupos, alternar }: PropsOpcion) {
  if (nodo.ruta) {
    const ruta = nodo.ruta
    return (
      <NavLink to={ruta} end className={({ isActive }) => `nav-enlace${isActive ? ' activo' : ''}`} title={plegado ? nodo.descripcion : undefined}
        onClick={e => { e.preventDefault(); alNavegar(ruta) }}>
        <Icono nombre={nodo.simbolo} />
        <span className="nav-texto">{nodo.descripcion}</span>
      </NavLink>
    )
  }
  // Submenú desplegable. Con el menú plegado (solo íconos) se muestran todas las opciones, separadas por grupo.
  const abierto = grupos[nodo.descripcion] ?? contieneRuta(nodo, actual)
  const idHijos = `nav-grupo-${nodo.id}`
  return (
    <div className={`nav-grupo${abierto ? ' abierto' : ''}`} role="group" aria-label={nodo.descripcion}>
      <button type="button" className="nav-cabecera" aria-expanded={abierto} aria-controls={idHijos} onClick={() => alternar(nodo.descripcion, !abierto)}>
        <Icono nombre={nodo.simbolo} />
        <span className="nav-texto">{nodo.descripcion}</span>
        <span className="nav-flecha"><Icono nombre="abajo" tamano={16} /></span>
      </button>
      {(abierto || plegado) && (
        <div id={idHijos} className="nav-hijos">
          {nodo.hijos.map(h => <Opcion key={h.id} nodo={h} plegado={plegado} alNavegar={alNavegar} ruta={actual} grupos={grupos} alternar={alternar} />)}
        </div>
      )}
    </div>
  )
}

function MenuUsuario({ nombre, detalle, alSalir }: { nombre: string; detalle: string; alSalir: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierto(false) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera); document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierto])
  return (
    <div className="usuario" ref={raiz}>
      <button type="button" className="usuario-boton" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto(a => !a)}>
        <span className="avatar" aria-hidden="true">{iniciales(nombre)}</span>
        <span className="usuario-nombre">{nombre}</span>
        <span className="solo-lectores">Menú de usuario</span>
      </button>
      {abierto && (
        <div className="usuario-menu" role="menu">
          <div className="usuario-datos"><strong>{nombre}</strong><span>{detalle}</span></div>
          <button type="button" role="menuitem" onClick={() => { setAbierto(false); alSalir() }}><Icono nombre="salir" tamano={18} /> Cerrar sesión</button>
        </div>
      )}
    </div>
  )
}

export function Layout({ menu }: { menu: NodoMenu[] }) {
  const { estado, salir } = useSesion()
  const { confirmar } = useCambios()
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const [abierto, setAbierto] = useState(false)
  const [plegado, setPlegado] = useState(leerPlegado)
  const [grupos, setGrupos] = useState<EstadoGrupos>(leerGrupos)
  const alternarGrupo = (titulo: string, abierto: boolean) => setGrupos(g => { const n = { ...g, [titulo]: abierto }; guardarGrupos(n); return n })

  // Al llegar a una pantalla, su grupo se abre aunque el usuario lo hubiera cerrado.
  useEffect(() => {
    const abrir = menu.filter(n => !n.ruta && contieneRuta(n, ubicacion.pathname) && grupos[n.descripcion] === false)
    if (abrir.length) setGrupos(g => { const n = { ...g }; for (const x of abrir) delete n[x.descripcion]; guardarGrupos(n); return n })
  }, [ubicacion.pathname, menu]) // eslint-disable-line react-hooks/exhaustive-deps
  const botonMenu = useRef<HTMLButtonElement>(null)

  // Cajón móvil: Esc lo cierra y el foco vuelve al botón ☰.
  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); botonMenu.current?.focus() } }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [abierto])

  if (estado.fase !== 'activa') return null
  const s = estado.sesion
  const principal = hojas(menu).find(h => h.accionPrincipal)
  // Siempre navega a la ruta limpia: desde una cotización abierta, el cotizador empieza una nueva.
  const ir = (ruta: string) => { setAbierto(false); confirmar(() => navegar(ruta)) }
  const alternarPlegado = () => setPlegado(p => { guardarPlegado(!p); return !p })

  return (
    <div className="app">
      <header className="barra">
        <button ref={botonMenu} className="barra-menu" aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={abierto} aria-controls="menu-principal" onClick={() => setAbierto(a => !a)}>☰</button>
        {/* El logo vuelve al inicio (los accesos a todas las opciones); si hay cambios sin guardar, pregunta antes. */}
        <NavLink to="/" end className="barra-marca" aria-label="Ir al inicio" title="Ir al inicio" onClick={e => { e.preventDefault(); ir('/') }}>
          <img src={`${import.meta.env.BASE_URL}logo-blanco.png`} alt="Ficohsa Seguros" className="barra-logo" />
          <span className="barra-producto">Seguros Online</span>
        </NavLink>
        {ubicacion.pathname === '/' && <SelectorIntermediario />}
        <MenuUsuario nombre={s.nombre} detalle={`${s.nombreIntermediario} · ${s.codIntermediario}`} alSalir={() => confirmar(() => void salir())} />
      </header>
      <div className={`cuerpo${plegado ? ' nav-plegada' : ''}`}>
        {abierto && <div className="nav-fondo" aria-hidden="true" onClick={() => setAbierto(false)} />}
        <nav id="menu-principal" className={`nav${abierto ? ' abierto' : ''}`} aria-label="Menú principal">
          {principal && (
            <button type="button" className="boton boton-primario nav-principal" title={plegado ? principal.accionPrincipal : undefined}
              aria-current={ubicacion.pathname === principal.ruta && !ubicacion.search ? 'page' : undefined}
              onClick={() => ir(principal.ruta!)}>
              <Icono nombre="mas" /><span className="nav-texto">{principal.accionPrincipal}</span>
            </button>
          )}
          <div className="nav-lista">
            {menu.map(n => <Opcion key={n.id} nodo={n} plegado={plegado} alNavegar={ir} ruta={ubicacion.pathname} grupos={grupos} alternar={alternarGrupo} />)}
          </div>
          <button type="button" className="nav-plegar" onClick={alternarPlegado} aria-label={plegado ? 'Mostrar menú' : 'Ocultar menú'} title={plegado ? 'Mostrar menú' : 'Ocultar menú'}>
            <Icono nombre={plegado ? 'desplegar' : 'plegar'} tamano={18} /><span className="nav-texto">Ocultar</span>
          </button>
        </nav>
        <main className="principal"><Outlet /></main>
      </div>
      {s.ultimaConexion && <footer className="pie">Última conexión: {s.ultimaConexion}</footer>}
      <AvisoVencimiento minutos={s.minutosExpiracion} />
    </div>
  )
}
