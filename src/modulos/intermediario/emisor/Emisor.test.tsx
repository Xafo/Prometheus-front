import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorCambios, ProveedorToast } from '../../../compartido/ui'
import { EmisorAsistente } from './Emisor'
import { fechaHonduras, normalizarDocumento } from './validaciones'

type Respuesta = [unknown, number?]

const cliente = { nombre: 'Cliente de prueba', identidad: '0801199012345', tipo: 'natural', estado: 'ACT' }
const opcion = (codigo: string, descripcion: string) => ({ codigo, descripcion })
const respuestas: Record<string, Respuesta> = {}
const fetchSimulado = vi.fn(async (entrada: string, peticion: RequestInit) => {
  const ruta = entrada.split('/api/intermediario/emisor')[1]
  const respuesta = respuestas[peticion.method + ' ' + ruta]
  if (!respuesta) throw new Error('Solicitud inesperada: ' + ruta)
  const [cuerpo, estado = 200] = respuesta
  return new Response(JSON.stringify(cuerpo), { status: estado })
})

function montar() {
  return render(<ProveedorToast><ProveedorCambios><EmisorAsistente /></ProveedorCambios></ProveedorToast>)
}

async function buscar(documento = cliente.identidad) {
  await userEvent.type(await screen.findByLabelText('Documento'), documento)
  await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
}

beforeEach(() => {
  for (const ruta of Object.keys(respuestas)) delete respuestas[ruta]
  respuestas['GET /estado'] = [{ disponible: true }]
  fetchSimulado.mockClear()
  vi.stubGlobal('fetch', fetchSimulado)
})
afterEach(() => vi.unstubAllGlobals())

describe('Emisor del intermediario', () => {
  it('completa la emisión y envía ficha y expediente solo a las rutas correspondientes', async () => {
    const poliza = { numero: 'AUTO-25', certificado: 1, producto: 'Auto', plan: 'Plus', moneda: 'HNL', expediente: 'expediente-simulado' }
    const campos = [{ id: 'CAMPO01', etiqueta: 'Placa', tipo: 'texto', longitud: 10, decimales: 0, dependientes: [], valor: null }]
    Object.assign(respuestas, {
      'POST /clientes/buscar': [{ estado: 'encontrado', cliente, ficha: 'ficha-simulada' }],
      'GET /planes': [[{ idEmiWeb: 501, producto: 'AUTO', descProducto: 'Auto', descPlan: 'Plus' }]],
      'GET /catalogos/oficinas': [[opcion('001', 'Tegucigalpa')]],
      'GET /catalogos/monedas?producto=AUTO': [[opcion('HNL', 'Lempiras')]],
      'GET /clientes/direcciones-cobro': [[{ numero: 1, direccion: 'Colonia de prueba' }]],
      'POST /polizas': [poliza, 201],
      'GET /polizas/datos-particulares': [{ certificado: 1, existe: false, campos }],
      'PUT /polizas/datos-particulares': [{ certificado: 1, existe: true, campos: [{ ...campos[0], valor: 'HAA0001' }] }],
      'GET /polizas/formas-pago': [[{ codigo: 'A-01', nombre: 'Contado', giros: 1 }]],
      'POST /polizas/tarificar': [{ formaPago: 'A-01', prima: { calculada: true, moneda: 'HNL', total: 1000 } }],
      'GET /polizas/beneficiario': [{ opciones: [opcion('BAN', 'Banco')], guardado: null }],
      'PUT /polizas/beneficiario': [{ opciones: [opcion('BAN', 'Banco')], guardado: { ...opcion('BAN', 'Banco'), monto: 0 } }],
      'POST /polizas/emitir': [{ numero: 'AUTO-25', certificado: 1, operacion: 42 }],
    })
    montar()
    await buscar('0801-1990-12345')
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar a póliza' }))
    const plan = await screen.findByRole('option', { name: 'Auto · Plus' })
    await userEvent.selectOptions(screen.getByLabelText('Producto y plan'), plan)
    await screen.findByRole('option', { name: 'Lempiras' })
    await userEvent.selectOptions(screen.getByLabelText('Oficina de emisión'), '001')
    await userEvent.selectOptions(screen.getByLabelText('Oficina de suscripción'), '001')
    await userEvent.selectOptions(screen.getByLabelText('Moneda'), 'HNL')
    await userEvent.selectOptions(screen.getByLabelText('Dirección de cobro'), '1')
    const inicio = screen.getByLabelText('Inicio de vigencia') as HTMLInputElement
    expect(inicio.min).toBe(fechaHonduras(-5))
    fireEvent.change(inicio, { target: { value: fechaHonduras(-6) } })
    expect(inicio.validity.rangeUnderflow).toBe(true)
    fireEvent.change(inicio, { target: { value: fechaHonduras() } })
    await userEvent.click(screen.getByRole('button', { name: 'Crear póliza' }))
    await userEvent.type(await screen.findByLabelText('Placa'), 'HAA0001')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await screen.findByRole('option', { name: 'Contado' })
    await userEvent.selectOptions(screen.getByLabelText('Forma de pago'), 'A-01')
    await userEvent.click(screen.getByRole('button', { name: 'Calcular prima' }))
    await userEvent.selectOptions(await screen.findByLabelText('Acreedor'), 'BAN')
    await userEvent.click(screen.getByRole('button', { name: 'Revisar emisión' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Emitir póliza' }))
    expect(await screen.findByText('Póliza emitida.')).toBeInTheDocument()

    const peticion = (ruta: string, metodo: string) => fetchSimulado.mock.calls.find(([url, req]) =>
      url.endsWith(ruta) && req.method === metodo)?.[1]
    expect(peticion('/polizas', 'POST')).toMatchObject({ headers: { 'X-Cliente-Emision': 'ficha-simulada' } })
    expect(peticion('/polizas/emitir', 'POST')).toMatchObject({
      headers: { 'X-Expediente-Emision': 'expediente-simulado' }, body: JSON.stringify({ formaPago: 'A-01' }),
    })
    expect(JSON.stringify(localStorage)).not.toMatch(/ficha-simulada|expediente-simulado/)
  })

  it.each(['pep', 'bloqueado'])('muestra el aviso para cliente %s y detiene el flujo', async estado => {
    respuestas['POST /clientes/buscar'] = [{ estado, mensaje: 'Restricción de prueba' }]
    montar()
    await buscar()
    expect(await screen.findByText('Restricción de prueba')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continuar a póliza' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Guardar cliente' })).toBeNull()
  })

  it('muestra los motivos de activación en VAL y permite reintentar', async () => {
    respuestas['POST /clientes/buscar'] = [{ estado: 'encontrado', cliente: { ...cliente, estado: 'VAL' }, ficha: 'val' }]
    respuestas['GET /clientes/contacto'] = [{ direcciones: [], telefonos: [], correos: [] }]
    respuestas['GET /catalogos/cliente'] = [{}]
    respuestas['POST /clientes/activar'] = [{ title: 'No se pudo activar', codigo: 'NO_ACTIVADO', motivos: ['Falta dirección', 'Falta teléfono'] }, 422]
    montar()
    await buscar()
    await userEvent.click(await screen.findByRole('button', { name: 'Activar cliente' }))
    expect(await screen.findByText('Falta dirección')).toBeInTheDocument()
    expect(screen.getByText('Falta teléfono')).toBeInTheDocument()
    respuestas['POST /clientes/activar'] = [{ ficha: 'act' }]
    await userEvent.click(screen.getByRole('button', { name: 'Activar cliente' }))
    expect(await screen.findByRole('button', { name: 'Continuar a póliza' })).toBeInTheDocument()
  })

  it('usa la disponibilidad de la API para mostrar el aviso de OMERHSA', async () => {
    respuestas['GET /estado'] = [{ disponible: false, mensaje: 'La emisión OMERHSA no está disponible.' }]
    montar()
    expect(await screen.findByText('La emisión OMERHSA no está disponible.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Buscar' })).toBeNull()
    expect(fetchSimulado).toHaveBeenCalledTimes(1)
  })

  it('retoma la mejora desde la bandeja con un expediente renovado', async () => {
    respuestas['GET /mejoras'] = [[{ gestion: 42, cliente: 'Cliente de prueba', fecha: '01/01/2026', etapa: 3 }]]
    respuestas['POST /mejoras/42/retomar'] = [{
      numero: 'AUTO-25', certificado: 1, producto: 'Auto', plan: 'Plus', moneda: 'HNL',
      expediente: 'expediente-renovado', gestion: 42,
    }]
    respuestas['GET /polizas/datos-particulares'] = [{ certificado: 1, existe: true, campos: [] }]
    montar()
    await userEvent.click(await screen.findByRole('button', { name: 'Mejoras pendientes' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Retomar gestión 42' }))
    expect(await screen.findByRole('heading', { name: 'Datos particulares' })).toBeInTheDocument()
    expect(fetchSimulado.mock.calls.find(([url]) => url.endsWith('/polizas/datos-particulares'))?.[1]).toMatchObject({
      headers: { 'X-Expediente-Emision': 'expediente-renovado' },
    })
  })

  it('valida el documento antes de consultar y calcula la fecha en Honduras', async () => {
    montar()
    await buscar('123')
    expect(screen.getByText('La identidad tiene 13 dígitos.')).toBeInTheDocument()
    expect(fetchSimulado).toHaveBeenCalledTimes(1)
    expect(normalizarDocumento('rtn', '0801-9001234567')).toBe('08019001234567')
    expect(normalizarDocumento('extranjero', 'a-1234')).toBe('A1234')
    expect(normalizarDocumento('extranjero', 'a/1234')).toBeNull()
    expect(fechaHonduras(-5, new Date('2026-12-04T02:00:00Z'))).toBe('2026-11-28')
  })
})
