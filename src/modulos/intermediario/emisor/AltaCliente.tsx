import { useState } from 'react'
import { AvisoError, Campo, Esqueleto } from '../../../compartido/ui'
import { leerError } from '../../../compartido/api/errores'
import { emisor, type ClienteConFicha, type Opcion, type TipoDocumento } from './api'
import { Formulario, Lista, opciones, Texto, useConsulta } from './controles'
import { fechaHonduras } from './validaciones'
import type { Ejecutar } from './Emisor'

export type Catalogos = { estadosCiviles: Opcion[]; profesiones: Opcion[]; actividades: Opcion[]; profesionesApnfd: Opcion[]; paises: Opcion[] }
export type CatalogosJuridico = { tiposPersona: Opcion[]; tiposPropiedad: Opcion[]; tiposControl: Opcion[]; paises: Opcion[] }

export function cumplimiento(datos: FormData) {
  return {
    apnfd: datos.has('apnfd'), profesionApnfd: datos.get('profesionApnfd'),
    contratistaEstado: datos.has('contratistaEstado'), ong: datos.has('ong'),
  }
}

export function CamposCumplimiento({ catalogo }: { catalogo: Catalogos }) {
  const [apnfd, cambiar] = useState(false)
  return <>
    <label><input type="checkbox" name="apnfd" checked={apnfd} onChange={e => cambiar(e.target.checked)} /> Actividades y profesiones no financieras designadas (APNFD)</label>
    {apnfd && <Lista nombre="profesionApnfd" etiqueta="Profesión APNFD" opciones={catalogo.profesionesApnfd} />}
    <label><input type="checkbox" name="contratistaEstado" /> Contratista del Estado</label>
    <label><input type="checkbox" name="ong" /> Organización no gubernamental</label>
  </>
}

export function AltaCliente({ tipo, documento, ocupado, ejecutar, continuar }: {
  tipo: TipoDocumento; documento: string; ocupado: boolean; ejecutar: Ejecutar; continuar: (cliente: ClienteConFicha) => void
}) {
  const catalogo = useConsulta<Catalogos>('/catalogos/cliente')
  const juridico = useConsulta<CatalogosJuridico>(tipo === 'rtn' ? '/catalogos/cliente-juridico' : null)
  const error = catalogo?.error ?? juridico?.error
  if (error) return <AvisoError error={leerError(error)} />
  if (!catalogo?.datos || (tipo === 'rtn' && !juridico?.datos)) return <Esqueleto alto={150} />
  const natural = tipo === 'identidad'
  const k = catalogo.datos
  const j = juridico?.datos
  const hoy = fechaHonduras()
  return <Formulario titulo="Crear cliente" texto="Guardar cliente" ocupado={ocupado} guardar={datos => {
    const cuerpo = Object.fromEntries([...datos.entries()].filter(([, valor]) => valor !== ''))
    const otros = cumplimiento(datos)
    void ejecutar(async () => continuar(await emisor<ClienteConFicha>(j ? '/clientes/juridicos' : '/clientes', {
      cuerpo: j ? {
        ...cuerpo, rtn: documento, cumplimiento: otros,
        ventasAnuales: Number(datos.get('ventasAnuales')), totalActivos: Number(datos.get('totalActivos')),
      } : {
        ...cuerpo, tipo: natural ? 'natural' : 'extranjero', cumplimiento: otros,
        ...(natural ? { tipoDocumento: '1', paisNacimiento: '340', documento } :
          datos.get('tipoDocumento') === '21' ? { carneResidencia: documento } : { documento }),
        tiempoLaborar: cuerpo.tiempoLaborar ? Number(cuerpo.tiempoLaborar) : undefined,
      },
    })))
  }}>
    <p>Documento <strong>{documento}</strong></p>
    {j ? <>
      <Lista etiqueta="Tipo de persona jurídica" nombre="tipoPersona" opciones={j.tiposPersona} />
      <Texto etiqueta="Razón social" nombre="razonSocial" />
      <Texto etiqueta="Actividad económica" nombre="actividadEconomica" />
      <Campo etiqueta="Ventas anuales" name="ventasAnuales" type="number" min={0} step="0.01" required />
      <Campo etiqueta="Total de activos" name="totalActivos" type="number" min={0} step="0.01" required />
      <Campo etiqueta="Fecha de constitución" name="fechaConstitucion" type="date" min="1800-01-01" max={hoy} required />
      <Lista etiqueta="País de constitución" nombre="paisConstitucion" opciones={j.paises} />
    </> : <>
      <Texto etiqueta="Primer nombre" nombre="primerNombre" />
      <Texto etiqueta="Segundo nombre" nombre="segundoNombre" obligatorio={false} />
      <Texto etiqueta="Primer apellido" nombre="primerApellido" />
      <Texto etiqueta="Segundo apellido" nombre="segundoApellido" obligatorio={false} />
      <Lista etiqueta="Sexo" nombre="sexo" opciones={opciones(['F', 'Femenino'], ['M', 'Masculino'])} />
      {!natural && <>
        <Lista etiqueta="País de nacimiento" nombre="paisNacimiento" opciones={k.paises} />
        <Lista etiqueta="Tipo de documento extranjero" nombre="tipoDocumento" opciones={opciones(['4', 'Pasaporte'], ['21', 'Carné de residencia'], ['20', 'Dependiente'])} />
        <Campo etiqueta="Vencimiento del documento" name="vencimientoDocumento" type="date" min={hoy} />
      </>}
      {natural && <Texto etiqueta="RTN (opcional)" nombre="rtn" obligatorio={false} />}
      <Campo etiqueta="Fecha de nacimiento" name="fechaNacimiento" type="date" min="1900-01-01" max={hoy} required />
      <Lista etiqueta="Estado civil" nombre="estadoCivil" opciones={k.estadosCiviles} />
      <Texto etiqueta="Cónyuge (opcional)" nombre="conyuge" obligatorio={false} />
      <Lista etiqueta="Profesión" nombre="profesion" opciones={k.profesiones} />
      <Lista etiqueta="Actividad económica" nombre="actividad" opciones={k.actividades} />
      <Texto etiqueta="Origen de los recursos" nombre="origenRecursos" />
      <Texto etiqueta="Lugar de nacimiento (opcional)" nombre="lugarNacimiento" obligatorio={false} />
      <Texto etiqueta="Empresa (opcional)" nombre="empresa" obligatorio={false} />
      <Texto etiqueta="Departamento laboral (opcional)" nombre="departamentoLabora" obligatorio={false} />
      <Texto etiqueta="Puesto (opcional)" nombre="puestoLabora" obligatorio={false} />
      <Campo etiqueta="Años de trabajo (opcional)" name="tiempoLaborar" type="number" min={0} max={80} />
    </>}
    <CamposCumplimiento catalogo={k} />
  </Formulario>
}
