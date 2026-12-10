import { useState } from 'react'
import { AvisoError, Campo, Esqueleto, Selector } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { type CatalogosJuridico } from './AltaCliente'
import { emisor } from './api'
import { CamposGeografia } from './CompletarCliente'
import { Formulario, Lista, opciones, Texto, useConsulta } from './controles'
import type { Ejecutar } from './Emisor'

type Juridico = {
  representantes: { nombre: string }[]
  propiedad: { nombre: string }[]
  control: { nombre: string }[]
  referencias: { nombre: string }[]
  proveedores: { nombre: string }[]
  paisesOpera: { pais: string; departamento: string }[]
}

const secciones = opciones(['representantes', 'Representante legal'], ['propiedad', 'Estructura de propiedad'],
  ['control', 'Estructura de control'], ['referencias', 'Referencias'], ['proveedores', 'Proveedores'], ['paises-opera', 'Países donde opera'])

export function DatosJuridicos({ ficha, ocupado, ejecutar }: { ficha: string; ocupado: boolean; ejecutar: Ejecutar }) {
  const catalogo = useConsulta<CatalogosJuridico>('/catalogos/cliente-juridico')
  const consulta = useConsulta<Juridico>('/clientes/juridico', { ficha })
  const [guardado, guardar] = useState<Juridico>()
  const [seccion, cambiar] = useState('')
  const datos = guardado ?? consulta?.datos
  const error = catalogo?.error ?? consulta?.error
  if (error) return <AvisoError error={leerError(error)} />
  if (!catalogo?.datos || !datos) return <Esqueleto alto={120} />
  const k = catalogo.datos
  const titulo = secciones.find(o => o.codigo === seccion)?.descripcion
  const miembro = seccion === 'propiedad' || seccion === 'control'
  return <>
    <dl>{secciones.map(({ codigo, descripcion }) => {
      const filas = codigo === 'paises-opera' ? datos.paisesOpera.map(p => [p.pais, p.departamento].filter(Boolean).join(' · '))
        : datos[codigo as Exclude<keyof Juridico, 'paisesOpera'>].map(d => d.nombre)
      return <div key={codigo}><dt>{descripcion}</dt><dd>{filas.join(' · ') || 'Sin registros'}</dd></div>
    })}</dl>
    <Selector etiqueta="Agregar dato jurídico" opciones={secciones} valor={seccion} alCambiar={cambiar} disabled={ocupado} />
    {titulo && <Formulario key={seccion} titulo={titulo} texto="Agregar" ocupado={ocupado} guardar={formulario => {
      const cuerpo: Record<string, unknown> = Object.fromEntries(formulario)
      if (miembro) cuerpo.pep = formulario.has('pep')
      if (seccion === 'propiedad') {
        cuerpo.nivel = Number(formulario.get('nivel'))
        cuerpo.porcentaje = Number(formulario.get('porcentaje'))
        cuerpo.cotizaBolsa = formulario.has('cotizaBolsa')
      }
      void ejecutar(async () => {
        guardar(await emisor<Juridico>('/clientes/' + seccion, { ficha, cuerpo }))
        cambiar('')
      })
    }}>
      {seccion === 'representantes' && <>
        <Lista etiqueta="Tipo de documento" nombre="tipo" opciones={opciones(['identidad', 'Identidad'], ['extranjero', 'Pasaporte o carné'])} />
        <Texto etiqueta="Documento del representante" nombre="documento" />
      </>}
      {miembro && <>
        <Lista etiqueta="Tipo" nombre="tipo" opciones={seccion === 'propiedad' ? k.tiposPropiedad : k.tiposControl} />
        <Texto etiqueta="Nombre" nombre="nombre" />
        <Texto etiqueta="Identificación" nombre="identificacion" />
        <Lista etiqueta="Nacionalidad" nombre="nacionalidad" opciones={k.paises} />
        <label><input name="pep" type="checkbox" /> Persona expuesta políticamente</label>
      </>}
      {seccion === 'propiedad' && <>
        <Campo etiqueta="Nivel" name="nivel" type="number" min={1} max={10} required />
        <Campo etiqueta="Porcentaje" name="porcentaje" type="number" min={0.01} max={100} step="0.01" required />
        <label><input name="cotizaBolsa" type="checkbox" /> Cotiza en bolsa</label>
      </>}
      {seccion === 'referencias' && <Lista etiqueta="Tipo de referencia" nombre="tipo" opciones={opciones(['001', 'Comercial'], ['002', 'Bancaria'])} />}
      {(seccion === 'referencias' || seccion === 'proveedores') && <>
        <Texto etiqueta="Nombre" nombre="nombre" />
        <Texto etiqueta="Teléfono (opcional)" nombre="telefono" tipo="tel" obligatorio={false} />
      </>}
      {seccion === 'paises-opera' && <CamposGeografia paises={k.paises} completa={false} />}
    </Formulario>}
  </>
}
