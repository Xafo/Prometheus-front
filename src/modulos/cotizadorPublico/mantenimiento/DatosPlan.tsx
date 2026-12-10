import { useEffect, useState } from 'react'
import { AvisoError, Boton, Campo, Selector, useCambiosSinGuardar, useToast } from '../../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import * as api from './api'
import { codigoDesde, type Catalogo, type DatosPlan as Datos, type Plan } from './tipos'

const desdePlan = (p: Plan): Datos => ({ nombre: p.nombre, descripcion: p.descripcion, activo: p.activo, agrupador: p.agrupador, moneda: p.moneda })

/** Campos comunes de un plan nuevo o existente. `codigo` solo se pide al crear. */
export function CamposDatosPlan({ datos, catalogo, errores = {}, alCambiar, conCodigo }: {
  datos: Datos; catalogo: Catalogo; errores?: Record<string, string>; alCambiar: (d: Datos) => void; conCodigo?: boolean
}) {
  return (
    <div className="rejilla-cp">
      {conCodigo && <Campo etiqueta="Código" value={datos.codigo ?? ''} maxLength={40} required error={errores.codigo} ayuda="Letras, números y _. Ej. AUTOS_PLUS" onChange={e => alCambiar({ ...datos, codigo: e.target.value })} />}
      <Campo etiqueta="Nombre" value={datos.nombre} maxLength={80} required error={errores.nombre} onChange={e => alCambiar({ ...datos, nombre: e.target.value })} />
      <Campo etiqueta="Descripción (opcional)" value={datos.descripcion ?? ''} maxLength={200} onChange={e => alCambiar({ ...datos, descripcion: e.target.value || null })} />
      <Selector etiqueta="Moneda" valor={datos.moneda} placeholder="Elige…" alCambiar={v => alCambiar({ ...datos, moneda: v === 'US' ? 'US' : 'L' })}
        opciones={[{ codigo: 'L', descripcion: 'Lempiras (L)' }, { codigo: 'US', descripcion: 'Dólares (US$)' }]} />
      <Selector etiqueta="Agrupador (comparativo)" valor={datos.agrupador ?? ''} placeholder="Sin agrupador (plan individual)" error={errores.agrupador}
        ayuda="Los planes del mismo agrupador se comparan en el resultado." alCambiar={v => alCambiar({ ...datos, agrupador: v || null })}
        opciones={catalogo.agrupadores.map(a => ({ codigo: a.codigo, descripcion: a.nombre }))} />
    </div>
  )
}

type Props = { plan: Plan; catalogo: Catalogo; alRecargar: () => Promise<unknown>; alCatalogo: () => Promise<unknown> }

/** Nombre, moneda, agrupador y si el plan aparece en el Cotizador Público. También crea agrupadores. */
export function DatosPlan({ plan, catalogo, alRecargar, alCatalogo }: Props) {
  const toast = useToast()
  const [datos, setDatos] = useState<Datos>(desdePlan(plan))
  const [sucio, setSucio] = useState(false)
  const [error, setError] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [agrupador, setAgrupador] = useState('')
  const [errorAgrupador, setErrorAgrupador] = useState<ErrorMostrable>('')

  useEffect(() => { setDatos(desdePlan(plan)); setSucio(false) }, [plan])

  const guardar = async () => {
    setOcupado('guardar'); setError('')
    try { await api.actualizarPlan(plan.codigo, datos); setSucio(false); await alRecargar(); toast('Plan guardado.', 'exito'); return true }
    catch (e) { setError(leerError(e, 'No pudimos guardar el plan.')); return false }
    finally { setOcupado(null) }
  }
  useCambiosSinGuardar('cp-plan', sucio, guardar)

  const crearAgrupador = async () => {
    setErrorAgrupador(''); setOcupado('agrupador')
    try {
      const a = await api.crearAgrupador({ codigo: codigoDesde(agrupador), nombre: agrupador.trim() })
      await alCatalogo(); setAgrupador('')
      setDatos(d => ({ ...d, agrupador: a.codigo })); setSucio(true)
      toast(`Agrupador «${a.nombre}» creado. Guarda el plan para asignarlo.`, 'exito')
    } catch (e) { setErrorAgrupador(leerError(e, 'No pudimos crear el agrupador.')) } finally { setOcupado(null) }
  }

  const sinTarifa = !plan.tarifas.some(t => t.estado === 'Publicada')
  const errores = typeof error === 'object' ? error.campos : {}
  return (
    <div className="mcp-datos">
      <AvisoError error={error} />
      <section aria-labelledby="t-datos-plan">
        <h2 id="t-datos-plan">Datos del plan <span className="texto-suave mcp-codigo">{plan.codigo}</span></h2>
        <CamposDatosPlan datos={datos} catalogo={catalogo} errores={errores} alCambiar={d => { setDatos(d); setSucio(true) }} />
        <label className="mcp-check">
          <input type="checkbox" checked={datos.activo} onChange={e => { setDatos({ ...datos, activo: e.target.checked }); setSucio(true) }} />
          Disponible en el Cotizador Público
        </label>
        {datos.activo && sinTarifa && <p className="texto-suave">Aparecerá cuando tenga una tarifa publicada y vigente.</p>}
        <div className="acciones-paso"><Boton className="empuja" cargando={ocupado === 'guardar'} disabled={!sucio || !!ocupado} onClick={() => void guardar()}>Guardar plan</Boton></div>
      </section>
      <section aria-labelledby="t-agrupador" className="tarjeta mcp-nuevo">
        <h3 id="t-agrupador">Nuevo agrupador</h3>
        <AvisoError error={errorAgrupador} />
        <div className="mcp-fila">
          <Campo etiqueta="Nombre del agrupador" value={agrupador} maxLength={60} placeholder="Ej. Fico +" onChange={e => setAgrupador(e.target.value)} />
          <Boton variante="secundario" disabled={!agrupador.trim()} cargando={ocupado === 'agrupador'} onClick={() => void crearAgrupador()}>Crear</Boton>
        </div>
      </section>
    </div>
  )
}
