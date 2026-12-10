import { useCallback, useReducer, useRef, useState } from 'react'
import { useSesion } from '../../../app/Sesion'
import { ErrorApi } from '../../../compartido/api/cliente'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import { Alerta, AvisoError, Boton, Esqueleto, Pasos, Tarjeta, useCambios } from '../../../compartido/ui'
import type { Beneficiario, ClienteConFicha, Emision, Poliza, Tarifa } from './api'
import { useConsulta } from './controles'
import { BandejaMejoras } from './BandejaMejoras'
import { PasoCliente } from './PasoCliente'
import { PasoPoliza } from './PasoPoliza'
import { PasoDatosParticulares } from './PasoDatosParticulares'
import { PasoFormaPago } from './PasoFormaPago'
import { PasoBeneficiario } from './PasoBeneficiario'
import { PasoRevisar } from './PasoRevisar'
import { PasoResultado } from './PasoResultado'
import '../cotizaciones/cotizador/cotizador.css'
import './emisor.css'

export type Ejecutar = (operacion: () => Promise<void>) => Promise<void>

type Estado = {
  paso: number
  ciclo: number
  cliente?: ClienteConFicha
  poliza?: Poliza
  calculo?: { tarifa: Tarifa; forma: string }
  beneficiario?: Beneficiario | null
  emision?: Emision
  mejora?: number
}

type Accion =
  | { tipo: 'reiniciar' }
  | { tipo: 'cliente'; valor: ClienteConFicha }
  | { tipo: 'poliza'; valor: Poliza }
  | { tipo: 'tarifa'; valor: Tarifa; forma: string }
  | { tipo: 'beneficiario'; valor: Beneficiario | null }
  | { tipo: 'emitida'; valor: Emision }
  | { tipo: 'ir'; paso: number }
  | { tipo: 'mejora'; gestion: number }

function reducir(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case 'reiniciar': return { paso: 0, ciclo: estado.ciclo + 1 }
    case 'cliente': return { ...estado, cliente: accion.valor }
    case 'poliza': return { ...estado, poliza: accion.valor, paso: 2, mejora: undefined }
    case 'tarifa': return { ...estado, calculo: { tarifa: accion.valor, forma: accion.forma }, paso: estado.poliza?.colectiva ? 5 : 4 }
    case 'beneficiario': return { ...estado, beneficiario: accion.valor, paso: 5 }
    case 'emitida': return { paso: 6, ciclo: estado.ciclo, calculo: estado.calculo, emision: accion.valor }
    case 'mejora': return { paso: 0, ciclo: estado.ciclo + 1, mejora: accion.gestion }
    case 'ir': return { ...estado, paso: accion.paso }
  }
}

const pasos = ['Cliente', 'Póliza', 'Datos particulares', 'Forma de pago', 'Beneficiario', 'Revisar y emitir', 'Resultado']

export default function Emisor() {
  const { estado } = useSesion()
  if (estado.fase !== 'activa') return null
  return <EmisorAsistente key={JSON.stringify([estado.sesion.usuario, estado.sesion.codIntermediario])} />
}

export function EmisorAsistente() {
  const disponibilidad = useConsulta<{ disponible: boolean; mensaje: string | null; colectiva?: boolean }>('/estado')
  return <div className="emisor">
    <h1>Emisor</h1>
    {disponibilidad?.datos
      ? disponibilidad.datos.disponible ? <Asistente colectiva={!!disponibilidad.datos.colectiva} /> : <Alerta tipo="advertencia">{disponibilidad.datos.mensaje}</Alerta>
      : disponibilidad?.error ? <AvisoError error={leerError(disponibilidad.error)} /> : <Esqueleto alto={160} />}
  </div>
}

function Asistente({ colectiva }: { colectiva: boolean }) {
  const [estado, despachar] = useReducer(reducir, { paso: 0, ciclo: 0 })
  const [ocupado, cambiarOcupado] = useState(false)
  const [bandeja, mostrarBandeja] = useState(false)
  const [error, cambiarError] = useState<ErrorMostrable>('')
  const enCurso = useRef(false)
  const { confirmar } = useCambios()
  const { paso, cliente, poliza, calculo } = estado

  const revisarError = useCallback((error: unknown) => {
    const legible = leerError(error)
    if (error instanceof ErrorApi && error.estado === 404 &&
      (legible.codigo === 'CLIENTE_NO_VALIDO' || legible.codigo === 'EXPEDIENTE_NO_VALIDO')) {
      despachar({ tipo: 'reiniciar' })
      cambiarError('La emisión venció o cambió la sesión. Busca de nuevo al cliente para continuar.')
      return true
    }
    return false
  }, [])
  const ejecutar: Ejecutar = async operacion => {
    if (enCurso.current) return
    enCurso.current = true
    cambiarOcupado(true)
    cambiarError('')
    try { await operacion() } catch (error) {
      if (!revisarError(error)) cambiarError(leerError(error))
    } finally {
      enCurso.current = false
      cambiarOcupado(false)
    }
  }
  const ir = (siguiente: number) => {
    cambiarError('')
    despachar({ tipo: 'ir', paso: siguiente })
  }
  const reiniciar = () => {
    cambiarError('')
    despachar({ tipo: 'reiniciar' })
  }
  const acciones = { ocupado, ejecutar }

  return <>
    {!bandeja && <Pasos pasos={colectiva ? pasos.filter((_, indice) => indice !== 4) : pasos}
      actual={colectiva && paso > 4 ? paso - 1 : paso} etiqueta="Progreso de la emisión" desde={poliza ? 2 : 0}
      motivoFijado={poliza ? 'El cliente y el plan quedan fijos al crear la póliza.' : undefined}
      alElegir={!ocupado && !calculo ? indice => confirmar(() => ir(indice)) : undefined} />}
    <Tarjeta>
      <AvisoError error={error} />
      {estado.mejora && <Alerta tipo="exito">Gestión de mejora {estado.mejora} creada. Puedes retomarla en Mejoras pendientes.</Alerta>}
      {bandeja && <BandejaMejoras {...acciones} volver={() => mostrarBandeja(false)} continuar={valor => {
        mostrarBandeja(false)
        despachar({ tipo: 'poliza', valor })
      }} />}
      {paso === 0 && !bandeja && !colectiva && <Boton variante="texto" disabled={ocupado} onClick={() => mostrarBandeja(true)}>Mejoras pendientes</Boton>}
      {paso === 0 && !bandeja && <PasoCliente key={estado.ciclo} actual={cliente} {...acciones}
        aceptar={valor => despachar({ tipo: 'cliente', valor })} continuar={() => ir(1)} reiniciar={reiniciar} />}
      {paso === 1 && cliente && <PasoPoliza ficha={cliente.ficha} {...acciones}
        revisarError={revisarError} continuar={valor => despachar({ tipo: 'poliza', valor })} />}
      {paso === 2 && poliza && <PasoDatosParticulares poliza={poliza} {...acciones} revisarError={revisarError} continuar={() => ir(3)} />}
      {paso === 3 && poliza && <PasoFormaPago expediente={poliza.expediente} {...acciones} revisarError={revisarError}
        continuar={(valor, forma) => despachar({ tipo: 'tarifa', valor, forma })} />}
      {paso === 4 && poliza && <PasoBeneficiario expediente={poliza.expediente} {...acciones} revisarError={revisarError}
        continuar={valor => despachar({ tipo: 'beneficiario', valor })} />}
      {paso === 5 && poliza && calculo && <PasoRevisar cliente={cliente?.cliente} poliza={poliza} {...calculo}
        beneficiario={estado.beneficiario ?? null} {...acciones} continuar={valor => despachar({ tipo: 'emitida', valor })}
        alPedirMejora={gestion => despachar({ tipo: 'mejora', gestion })} />}
      {paso === 6 && estado.emision && calculo && <PasoResultado resultado={estado.emision} {...calculo} reiniciar={reiniciar} />}
      {poliza && <Boton variante="texto" disabled={ocupado} onClick={() => confirmar(reiniciar)}>Abandonar y empezar otra emisión</Boton>}
    </Tarjeta>
  </>
}
