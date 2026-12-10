import { lazy, Suspense, useMemo } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { Esqueleto, ProveedorCambios, ProveedorToast } from '../compartido/ui'
import { construirMenu, pantallaPermitida } from '../modulos/menu'
import { manifiestos } from '../modulos/registro'
import { Inicio } from './Inicio'
import { Layout } from './Layout'
import { Login } from './Login'
import { ProveedorSesion, useSesion } from './Sesion'
import { RUTA_PUBLICA } from '../modulos/cotizadorPublico/rutas'
import './app.css'

/** Página pública del Cotizador Público (sin sesión, D-23). Se carga aparte para no pesar en el portal. */
const PaginaCotizadorPublico = lazy(() => import('../modulos/cotizadorPublico/PaginaPublica'))

function Rutas() {
  const { estado } = useSesion()
  const { pathname } = useLocation()
  const permisos = estado.fase === 'activa' ? estado.sesion.permisos ?? [] : []
  const menu = useMemo(
    () => (estado.fase === 'activa' ? construirMenu(estado.menu, manifiestos, estado.sesion.permisos ?? []) : []),
    [estado],
  )

  // El Cotizador Público no necesita sesión: se atiende antes de pedir el login.
  if (pathname === RUTA_PUBLICA || pathname.startsWith(`${RUTA_PUBLICA}/`))
    return <Suspense fallback={<div className="cargando"><Esqueleto ancho={240} alto={24} /></div>}><PaginaCotizadorPublico /></Suspense>
  if (estado.fase === 'cargando') return <div className="cargando"><Esqueleto ancho={240} alto={24} /></div>
  if (estado.fase === 'anonimo') return <Login expirada={estado.motivo === 'expirada'} />

  return (
    <Routes>
      <Route element={<Layout menu={menu} />}>
        <Route index element={<Inicio menu={menu} />} />
        {manifiestos.flatMap(m => m.pantallas).map(p => {
          // Solo se enruta lo que el servidor permite (menú de Oracle o permisos propios del portal).
          return pantallaPermitida(p, estado.menu, permisos)
            ? <Route key={p.ruta} path={p.ruta} element={<Suspense fallback={<Esqueleto alto={120} />}><p.componente /></Suspense>} />
            : null
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <ProveedorToast>
        <ProveedorSesion>
          <ProveedorCambios>
            <Rutas />
          </ProveedorCambios>
        </ProveedorSesion>
      </ProveedorToast>
    </BrowserRouter>
  )
}
