import { useState } from 'react'
import { Alerta, Boton, Campo, Selector } from '../../../compartido/ui'
import { emisor, type Busqueda, type ClienteConFicha, type TipoDocumento } from './api'
import { AltaCliente } from './AltaCliente'
import { CompletarCliente } from './CompletarCliente'
import { Formulario, opciones } from './controles'
import { normalizarDocumento } from './validaciones'
import type { Ejecutar } from './Emisor'

const documentos = opciones(['identidad', 'Identidad'], ['rtn', 'RTN'], ['extranjero', 'Pasaporte o carné'])

export function PasoCliente({ actual, aceptar, ejecutar, ocupado, continuar, reiniciar }: {
  actual?: ClienteConFicha; aceptar: (cliente: ClienteConFicha) => void; ejecutar: Ejecutar; ocupado: boolean; continuar: () => void; reiniciar: () => void
}) {
  const [tipo, cambiarTipo] = useState<TipoDocumento>('identidad')
  const [busqueda, cambiarBusqueda] = useState<Busqueda>()
  const [documento, cambiarDocumento] = useState('')
  const [error, cambiarError] = useState('')
  if (actual) return <>
    {actual.aviso && <Alerta tipo="advertencia">{actual.aviso}</Alerta>}
    <p><strong>{actual.cliente.nombre}</strong> · {actual.cliente.identidad}</p>
    {actual.cliente.estado === 'ACT'
      ? <Boton onClick={continuar}>Continuar a póliza</Boton>
      : <CompletarCliente actual={actual} ocupado={ocupado} ejecutar={ejecutar} aceptar={aceptar} />}
    <Boton variante="texto" disabled={ocupado} onClick={reiniciar}>Buscar otro cliente</Boton>
  </>
  if (busqueda?.estado === 'no-existe') return <>
    <Alerta>{busqueda.mensaje}</Alerta>
    <AltaCliente tipo={tipo} documento={documento} ocupado={ocupado} ejecutar={ejecutar} continuar={aceptar} />
    <Boton variante="texto" disabled={ocupado} onClick={reiniciar}>Volver a buscar</Boton>
  </>
  return <>
    {busqueda && <Alerta tipo="advertencia">{busqueda.mensaje}</Alerta>}
    <Formulario titulo="Buscar cliente" texto="Buscar" ocupado={ocupado} guardar={datos => {
      const normalizado = normalizarDocumento(tipo, String(datos.get('documento')))
      if (!normalizado) {
        cambiarError(tipo === 'identidad' ? 'La identidad tiene 13 dígitos.' : tipo === 'rtn' ? 'El RTN tiene 14 dígitos.' : 'Escribe entre 5 y 20 letras o números.')
        return
      }
      cambiarError('')
      cambiarBusqueda(undefined)
      void ejecutar(async () => {
        const respuesta = await emisor<Busqueda>('/clientes/buscar', { cuerpo: { tipo, documento: normalizado } })
        cambiarDocumento(normalizado)
        cambiarBusqueda(respuesta)
        if (respuesta.estado === 'encontrado' && respuesta.cliente && respuesta.ficha) {
          aceptar({ cliente: respuesta.cliente, ficha: respuesta.ficha, aviso: respuesta.mensaje })
        }
      })
    }}>
      <Selector etiqueta="Tipo de documento" opciones={documentos} valor={tipo} alCambiar={v => {
        if (v) cambiarTipo(v as TipoDocumento)
        cambiarError('')
        cambiarBusqueda(undefined)
      }} required />
      <Campo etiqueta="Documento" name="documento" required error={error} />
    </Formulario>
  </>
}
