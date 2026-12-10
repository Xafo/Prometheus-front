import { useState } from 'react'
import { ErrorApi } from '../../../compartido/api/cliente'
import { leerError } from '../../../compartido/api/errores'
import { Alerta, AvisoError, Boton, Campo, Esqueleto, Selector } from '../../../compartido/ui'
import { CamposCumplimiento, cumplimiento, type Catalogos } from './AltaCliente'
import { emisor, type ClienteConFicha, type Opcion } from './api'
import { Formulario, Lista, opciones, Texto, useConsulta } from './controles'
import { DatosJuridicos } from './DatosJuridicos'
import type { Ejecutar } from './Emisor'

type Contacto = {
  direcciones: { direccion: string }[]
  telefonos: { numero: string }[]
  correos: { correo: string }[]
}

export function CamposGeografia({ paises, completa }: { paises: Opcion[]; completa: boolean }) {
  const [pais, cambiarPais] = useState('')
  const [departamento, cambiarDepartamento] = useState('')
  const [ciudad, cambiarCiudad] = useState('')
  const [municipio, cambiarMunicipio] = useState('')
  const ruta = (datos: Record<string, string>) => '/catalogos/geografia?' + new URLSearchParams(datos)
  const departamentos = useConsulta<Opcion[]>(pais ? ruta({ pais }) : null)
  const ciudades = useConsulta<Opcion[]>(completa && departamento ? ruta({ pais, departamento }) : null)
  const municipios = useConsulta<Opcion[]>(completa && ciudad ? ruta({ pais, departamento, ciudad }) : null)
  const colonias = useConsulta<Opcion[]>(completa && municipio ? ruta({ pais, departamento, ciudad, municipio }) : null)
  const error = departamentos?.error ?? ciudades?.error ?? municipios?.error ?? colonias?.error
  return <>
    {!!error && <AvisoError error={leerError(error)} />}
    <Selector name="pais" etiqueta="País" valor={pais} opciones={paises} required alCambiar={v => {
      cambiarPais(v); cambiarDepartamento(''); cambiarCiudad(''); cambiarMunicipio('')
    }} />
    <Selector name="departamento" etiqueta="Departamento" valor={departamento} opciones={departamentos?.datos ?? []} required={completa} alCambiar={v => {
      cambiarDepartamento(v); cambiarCiudad(''); cambiarMunicipio('')
    }} />
    {completa && <>
      <Selector name="ciudad" etiqueta="Ciudad" valor={ciudad} opciones={ciudades?.datos ?? []} required alCambiar={v => {
        cambiarCiudad(v); cambiarMunicipio('')
      }} />
      <Selector name="municipio" etiqueta="Municipio" valor={municipio} opciones={municipios?.datos ?? []} required alCambiar={cambiarMunicipio} />
      <Lista key={municipio} nombre="colonia" etiqueta="Colonia (opcional)" opciones={colonias?.datos ?? []} obligatoria={false} />
    </>}
  </>
}

export function CompletarCliente({ actual, ocupado, ejecutar, aceptar }: {
  actual: ClienteConFicha; ocupado: boolean; ejecutar: Ejecutar; aceptar: (cliente: ClienteConFicha) => void
}) {
  const { ficha, cliente } = actual
  const consulta = useConsulta<Contacto>('/clientes/contacto', { ficha })
  const catalogo = useConsulta<Catalogos>('/catalogos/cliente')
  const [guardado, cambiarContacto] = useState<Contacto>()
  const [motivos, cambiarMotivos] = useState<string[]>([])
  const [seccion, cambiarSeccion] = useState('')
  const contacto = guardado ?? consulta?.datos
  const error = consulta?.error ?? catalogo?.error
  if (error) return <AvisoError error={leerError(error)} />
  if (!contacto || !catalogo?.datos) return <Esqueleto alto={160} />
  const k = catalogo.datos
  function guardar(ruta: string, cuerpo: unknown) {
    void ejecutar(async () => {
      cambiarContacto(await emisor<Contacto>('/clientes/' + ruta, { ficha, cuerpo }))
      cambiarSeccion('')
    })
  }
  return <section>
    <h2>Completar y activar cliente</h2>
    <dl>
      <dt>Direcciones</dt><dd>{contacto.direcciones.map(d => d.direccion).join(' · ') || 'Sin direcciones'}</dd>
      <dt>Teléfonos</dt><dd>{contacto.telefonos.map(t => t.numero).join(' · ') || 'Sin teléfonos'}</dd>
      <dt>Correos</dt><dd>{contacto.correos.map(c => c.correo).join(' · ') || 'Sin correos'}</dd>
    </dl>
    <Selector etiqueta="Datos por completar" valor={seccion} alCambiar={cambiarSeccion} disabled={ocupado}
      opciones={opciones(['direccion', 'Dirección'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['cumplimiento', 'Cumplimiento'],
        ...(cliente.tipo === 'juridico' ? [['juridico', 'Datos jurídicos'] as [string, string]] : []))} />
    {seccion === 'direccion' && <Formulario titulo="Dirección" texto="Guardar dirección" ocupado={ocupado} guardar={datos =>
      guardar('direcciones', Object.fromEntries(datos))}>
      <Lista etiqueta="Tipo de dirección" nombre="tipo" inicial="C" opciones={opciones(['C', 'Cobro'], ['R', 'Residencial'], ['T', 'Trabajo'])} />
      <CamposGeografia paises={k.paises} completa />
      <Texto etiqueta="Calle" nombre="calle" />
      <Texto etiqueta="Edificio" nombre="edificio" />
    </Formulario>}
    {seccion === 'telefono' && <Formulario titulo="Teléfono" texto="Guardar teléfono" ocupado={ocupado} guardar={datos =>
      guardar('telefonos', { numero: datos.get('numero'), principal: datos.has('principal') })}>
      <Campo etiqueta="Número de teléfono" name="numero" type="tel" inputMode="tel" required />
      <label><input name="principal" type="checkbox" defaultChecked /> Principal</label>
    </Formulario>}
    {seccion === 'correo' && <Formulario titulo="Correo" texto="Guardar correo" ocupado={ocupado} guardar={datos =>
      guardar('correos', { correo: datos.get('correo'), principal: datos.has('principal'), documentosPago: datos.has('documentosPago'), documentosPoliza: datos.has('documentosPoliza') })}>
      <Texto etiqueta="Correo electrónico" nombre="correo" tipo="email" />
      <label><input name="principal" type="checkbox" defaultChecked /> Principal</label>
      <label><input name="documentosPago" type="checkbox" /> Recibe documentos de pago</label>
      <label><input name="documentosPoliza" type="checkbox" /> Recibe documentos de póliza</label>
    </Formulario>}
    {seccion === 'cumplimiento' && <Formulario titulo="Cumplimiento" texto="Guardar cumplimiento" ocupado={ocupado} guardar={datos => {
      void ejecutar(async () => {
        await emisor('/clientes/cumplimiento', { ficha, metodo: 'PUT', cuerpo: cumplimiento(datos) })
        aceptar({ ...actual, aviso: undefined })
        cambiarSeccion('')
      })
    }}><CamposCumplimiento catalogo={k} /></Formulario>}
    {seccion === 'juridico' && <DatosJuridicos ficha={ficha} ocupado={ocupado} ejecutar={ejecutar} />}
    {!!motivos.length && <Alerta tipo="advertencia"><ul>{motivos.map(m => <li key={m}>{m}</li>)}</ul></Alerta>}
    <Boton className="emisor-activar" cargando={ocupado} onClick={() => {
      cambiarMotivos([])
      void ejecutar(async () => {
        try {
          const activa = await emisor<{ ficha: string }>('/clientes/activar', { ficha, metodo: 'POST' })
          aceptar({ ficha: activa.ficha, cliente: { ...cliente, estado: 'ACT' } })
        } catch (error) {
          if (error instanceof ErrorApi && leerError(error).codigo === 'NO_ACTIVADO') {
            cambiarMotivos((error.cuerpo as { motivos: string[] }).motivos ?? [])
          }
          throw error
        }
      })
    }}>Activar cliente</Boton>
  </section>
}
