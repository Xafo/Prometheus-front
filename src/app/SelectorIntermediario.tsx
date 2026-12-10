import { useEffect, useState } from 'react'
import { elegirIntermediario, obtenerIntermediarios, type Intermediarios } from '../compartido/api/auth'
import { leerError, type ErrorMostrable } from '../compartido/api/errores'
import { AvisoError, Esqueleto, Selector, useToast } from '../compartido/ui'
import { useSesion } from './Sesion'

/**
 * Corredor con el que trabaja el usuario. Con varios asignados se elige aquí (el cotizador y el emisor usan
 * el elegido); con uno solo —p. ej. los usuarios de OMERHSA, 000268— se muestra fijo, sin selector.
 */
export function SelectorIntermediario() {
  const { recargar } = useSesion()
  const toast = useToast()
  const [datos, setDatos] = useState<Intermediarios | null>(null)
  const [error, setError] = useState<ErrorMostrable>('')
  const [cambiando, setCambiando] = useState(false)

  const cargar = () => {
    setError('')
    obtenerIntermediarios().then(setDatos).catch(e => setError(leerError(e, 'No pudimos cargar tus intermediarios.')))
  }
  useEffect(cargar, [])

  const cambiar = async (codigo: string) => {
    if (!datos || !codigo || codigo === datos.actual) return
    setCambiando(true); setError('')
    try {
      const nuevo = await elegirIntermediario(codigo)
      setDatos({ ...datos, actual: nuevo.codigo })
      await recargar()
      toast(`Ahora trabajas con ${nuevo.nombre}`, 'exito')
    } catch (e) {
      setError(leerError(e, 'No pudimos cambiar de intermediario.'))
    } finally { setCambiando(false) }
  }

  if (!datos && error) return <div className="selector-intermediario"><AvisoError error={error} alReintentar={cargar} /></div>
  if (!datos) return <div className="selector-intermediario"><Esqueleto alto={56} /></div>

  const actual = datos.opciones.find(o => o.codigo === datos.actual)
  if (datos.opciones.length <= 1) {
    return (
      <section className="selector-intermediario" aria-label="Intermediario">
        <span className="ceja">Intermediario</span>
        <p className="intermediario-fijo"><strong>{actual?.nombre ?? datos.actual}</strong> <span className="texto-suave">· {datos.actual}</span></p>
      </section>
    )
  }
  return (
    <section className="selector-intermediario" aria-label="Intermediario">
      <AvisoError error={error} />
      <Selector etiqueta="Intermediario activo" valor={datos.actual} alCambiar={v => void cambiar(v)} disabled={cambiando}
        title={actual ? `${actual.nombre} · ${actual.codigo}` : undefined}
        opciones={datos.opciones.map(o => {
          const nombre = o.nombre.length > 36 ? `${o.nombre.slice(0, 35).trimEnd()}…` : o.nombre
          return { codigo: o.codigo, descripcion: `${nombre} · ${o.codigo}` }
        })} />
    </section>
  )
}
