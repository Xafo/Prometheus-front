import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import { AvisoError, Boton, Campo, Icono } from '../../../compartido/ui'
import { buscarGestiones } from './api'
import { RecorridoGestion } from './RecorridoGestion'
import { RUTA_MI_STATUS } from './rutas'
import { TarjetaGestion } from './TarjetaGestion'
import type { EstadoGestion } from './tipos'
import './gestiones.css'

/** Acepta «25841», «25 841» o «#25841». */
export const numeroValido = (t: string) => /^#?\s*\d[\d\s]{0,17}$/.test(t.trim()) && t.replace(/\D/g, '').length <= 15

/**
 * Buscador de «Mi Status»: por N.º de gestión o de solicitud muestra la etapa en que va.
 * En el inicio (`enInicio`) el recorrido se abre en la pantalla Mi Status; allí se despliega en el mismo lugar.
 */
export function BuscadorStatus({ enInicio = false }: { enInicio?: boolean }) {
  const [texto, setTexto] = useState('')
  const [errorCampo, setErrorCampo] = useState('')
  const [error, setError] = useState<ErrorMostrable>('')
  const [buscando, setBuscando] = useState(false)
  const [resultado, setResultado] = useState<{ numero: string; gestiones: EstadoGestion[] } | null>(null)
  const [abierta, setAbierta] = useState<number | null>(null)

  const buscar = async (e?: FormEvent) => {
    e?.preventDefault()
    const t = texto.trim()
    if (!t) { setErrorCampo('Escribe el número de la gestión o de la solicitud.'); return }
    if (!numeroValido(t)) { setErrorCampo('Escribe solo números, p. ej. 25841.'); return }
    setErrorCampo(''); setError(''); setBuscando(true); setAbierta(null)
    try {
      const gestiones = await buscarGestiones(t.replace(/\D/g, ''))
      setResultado({ numero: t.replace(/\D/g, ''), gestiones })
      if (gestiones.length === 1 && !enInicio) setAbierta(gestiones[0].gestion)
    } catch (err) {
      setError(leerError(err, 'No pudimos buscar la gestión.'))
    } finally { setBuscando(false) }
  }

  return (
    <section className="buscador-status" aria-labelledby="t-status">
      <div className="buscador-status-titulo">
        <span className="buscador-status-icono"><Icono nombre="estado" tamano={22} /></span>
        <div>
          <h2 id="t-status">¿En qué va mi gestión?</h2>
          <p className="texto-suave">Busca por número de gestión o de solicitud y te decimos en qué etapa está.</p>
        </div>
      </div>
      <form className="buscador-status-form" onSubmit={buscar} role="search">
        <Campo etiqueta="N.º de gestión o de solicitud" inputMode="numeric" autoComplete="off" placeholder="Ej. 25841"
          value={texto} onChange={e => { setTexto(e.target.value); setErrorCampo('') }} error={errorCampo} maxLength={20} />
        <Boton type="submit" cargando={buscando}><Icono nombre="buscar" tamano={18} /> Buscar</Boton>
      </form>

      <AvisoError error={error} alReintentar={() => void buscar()} reintentando={buscando} />

      {resultado && (
        resultado.gestiones.length === 0
          ? <p className="buscador-status-vacio" role="status">No encontramos ninguna gestión ni solicitud con el número <strong>{resultado.numero}</strong>. Revisa que esté bien escrito.</p>
          : (
            <div className="lista-gestiones" role="status" aria-live="polite">
              {resultado.gestiones.map(g => (
                <div key={g.gestion}>
                  <TarjetaGestion g={g} accion={enInicio
                    ? <Link to={`${RUTA_MI_STATUS}?gestion=${g.gestion}`} className="enlace-accion">Ver recorrido →</Link>
                    : <Boton variante="texto" aria-expanded={abierta === g.gestion} onClick={() => setAbierta(a => (a === g.gestion ? null : g.gestion))}>
                        {abierta === g.gestion ? 'Ocultar recorrido' : 'Ver recorrido'}
                      </Boton>} />
                  {abierta === g.gestion && <RecorridoGestion gestion={g.gestion} />}
                </div>
              ))}
            </div>
          )
      )}
    </section>
  )
}
