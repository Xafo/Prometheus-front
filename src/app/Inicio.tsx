import { Link } from 'react-router'
import { Icono, Tarjeta } from '../compartido/ui'
import { hojas, type NodoMenu } from '../modulos/menu'
import { BuscadorStatus } from '../modulos/intermediario/gestiones/BuscadorStatus'
import { RUTA_MI_STATUS } from '../modulos/intermediario/gestiones/rutas'
import { useSesion } from './Sesion'

/** Secciones de accesos: una por grupo del menú, con el mismo título que el menú lateral. */
export function seccionesInicio(menu: NodoMenu[]): { titulo: string | null; accesos: NodoMenu[] }[] {
  return menu
    .filter(n => n.ruta !== RUTA_MI_STATUS) // Mi Status ya está arriba como buscador
    .map(n => (n.ruta ? { titulo: null, accesos: [n] } : { titulo: n.descripcion, accesos: hojas(n.hijos) }))
    .filter(s => s.accesos.length > 0)
}

/** Inicio: saludo, buscador de Mi Status y accesos por sección. */
export function Inicio({ menu }: { menu: NodoMenu[] }) {
  const { estado } = useSesion()
  const nombre = estado.fase === 'activa' ? estado.sesion.nombre.split(' ')[0] : ''
  const conStatus = hojas(menu).some(h => h.ruta === RUTA_MI_STATUS)
  const secciones = seccionesInicio(menu)
  return (
    <>
      <h1>Hola, {nombre}</h1>
      <p className="texto-suave">¿Qué quieres hacer hoy?</p>
      {conStatus && <BuscadorStatus enInicio />}
      {secciones.length === 0
        ? <Tarjeta><p>Todavía no hay opciones disponibles en el portal nuevo para tu usuario.</p></Tarjeta>
        : secciones.map((s, i) => (
          <section key={s.titulo ?? i} className="seccion-inicio" aria-label={s.titulo ?? undefined}>
            {s.titulo && <h2 className="seccion-inicio-titulo">{s.titulo}</h2>}
            <div className="accesos">
              {s.accesos.map(a => (
                <Link key={a.id} to={a.ruta!} className="acceso">
                  <Tarjeta>
                    <span className="acceso-icono"><Icono nombre={a.simbolo} tamano={22} /></span>
                    <h3>{a.etiquetaInicio ?? a.descripcion}</h3>
                    {a.resumen && <p className="texto-suave acceso-resumen">{a.resumen}</p>}
                    <span className="acceso-accion">{a.accionPrincipal ?? 'Abrir'} →</span>
                  </Tarjeta>
                </Link>
              ))}
            </div>
          </section>
        ))}
    </>
  )
}
