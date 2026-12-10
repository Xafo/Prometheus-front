import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Boton, Campo, Selector } from '../../../compartido/ui'
import { emisor, type Opcion } from './api'

export function useConsulta<T>(ruta: string | null, credencial?: { ficha?: string; expediente?: string }, revisarError?: (error: unknown) => void) {
  const [resultado, actualizar] = useState<{ ruta: string; datos?: T; error?: unknown }>()
  const { ficha, expediente } = credencial ?? {}
  useEffect(() => {
    if (!ruta) return
    let vigente = true
    emisor<T>(ruta, { ficha, expediente }).then(
      datos => { if (vigente) actualizar({ ruta, datos }) },
      error => {
        if (!vigente) return
        actualizar({ ruta, error })
        revisarError?.(error)
      },
    )
    return () => { vigente = false }
  }, [ruta, ficha, expediente, revisarError])
  return resultado?.ruta === ruta ? resultado : undefined
}

export function Formulario({ titulo, texto, ocupado, guardar, children }: {
  titulo: string; texto: string; ocupado: boolean; guardar: (datos: FormData) => void; children: ReactNode
}) {
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!ocupado) guardar(new FormData(evento.currentTarget))
  }
  return <section>
    <h2>{titulo}</h2>
    <form onSubmit={enviar}>
      <fieldset disabled={ocupado} className="emisor-campos">
        <div className="rejilla">{children}</div>
        <div className="acciones-paso"><Boton type="submit" cargando={ocupado}>{texto}</Boton></div>
      </fieldset>
    </form>
  </section>
}

export function Lista({ nombre, etiqueta, opciones, inicial = '', obligatoria = true }: {
  nombre: string; etiqueta: string; opciones: Opcion[]; inicial?: string; obligatoria?: boolean
}) {
  const [valor, cambiar] = useState(inicial)
  return <Selector name={nombre} etiqueta={etiqueta} opciones={opciones} valor={valor} alCambiar={cambiar} required={obligatoria} />
}

export function Texto({ nombre, etiqueta, obligatorio = true, tipo = 'text' }: {
  nombre: string; etiqueta: string; obligatorio?: boolean; tipo?: string
}) {
  return <Campo etiqueta={etiqueta} name={nombre} required={obligatorio} type={tipo} />
}

export const opciones = (...pares: [string, string][]): Opcion[] => pares.map(([codigo, descripcion]) => ({ codigo, descripcion }))
