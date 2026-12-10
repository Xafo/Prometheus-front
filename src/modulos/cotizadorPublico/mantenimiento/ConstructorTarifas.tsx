import { useEffect, useState } from 'react'
import { AvisoError, Boton, Campo, Insignia, Modal, useCambiosSinGuardar, useToast } from '../../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import { dinero } from '../../../compartido/formato/dinero'
import { FormularioDinamico } from '../FormularioDinamico'
import type { Formulario, Valores } from '../tipos'
import * as api from './api'
import { EditorPaso, NOMBRES_PASO, pasoNuevo } from './EditorPaso'
import { ACCIONES, ESTADOS, OPERADORES, type CampoDef, type Catalogo, type Plan, type Simulacion, type TarifaPaso, type TarifaVersion, type TipoPaso } from './tipos'

const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('es-HN', { timeZone: 'UTC' }) : '—')
/** Hoy en la fecha local del usuario (toISOString daba la fecha UTC: después de las 6 p. m. ya era «mañana»). */
const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Una línea que resume el paso, para el historial (solo lectura). */
export function resumenPaso(p: TarifaPaso, catalogo: Catalogo): string {
  const campo = (c: string | null) => catalogo.campos.find(x => x.codigo === c)?.etiqueta ?? c ?? '¿?'
  const accion = `${ACCIONES.find(a => a.valor === p.accion)?.texto ?? '¿?'} ${p.monto ?? '¿?'}${p.accion === 'Porcentaje' ? '%' : ''}`
  switch (p.tipoPaso) {
    case 'TablaTasas': return `Según ${campo(p.campoLookup)}, ${campo(p.campoBase)} × tasa (${p.tabla.length} opciones)`
    case 'Rangos': return `Según ${campo(p.campoLookup)}, ${campo(p.campoBase ?? p.campoLookup)} × tasa del tramo (${p.tabla.length} tramos)`
    case 'Condicion': return `Si ${campo(p.campoLookup)} ${OPERADORES.find(o => o.valor === p.operador)?.texto ?? '¿?'} ${p.valorComparacion ?? '¿?'}, ${accion}`
    case 'Recargo': return `Siempre ${accion}`
  }
}

type Props = { plan: Plan; catalogo: Catalogo; alRecargar: () => Promise<unknown> }

/**
 * Versiones de tarifa de un plan: historial, borrador editable paso a paso, simulador y publicación con vigencia.
 * Lo publicado lo usa el Cotizador Público desde ese momento; las versiones anteriores quedan como históricas.
 */
export function ConstructorTarifas({ plan, catalogo, alRecargar }: Props) {
  const toast = useToast()
  const guardado = plan.tarifas.find(t => t.estado === 'Borrador') ?? null
  const [pasos, setPasos] = useState<TarifaPaso[]>(guardado?.pasos ?? [])
  const [sucio, setSucio] = useState(false)
  const [error, setError] = useState<ErrorMostrable>('')
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [viendo, setViendo] = useState<number | null>(null)
  const [formulario, setFormulario] = useState<Formulario | null>(null)
  const [prueba, setPrueba] = useState<Valores>({})
  const [simulacion, setSimulacion] = useState<Simulacion | null>(null)
  const [publicando, setPublicando] = useState<{ desde: string; hasta: string } | null>(null)
  const m = plan.moneda

  // Otro plan u otro borrador guardado: se toma lo que hay en el servidor.
  // Solo al cambiar de plan o de borrador (no en cada recarga: guardar o simular recargan y no deben borrar el resultado).
  useEffect(() => { setPasos(guardado?.pasos ?? []); setSucio(false); setSimulacion(null) }, [plan.codigo, guardado?.numero]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPrueba({}); setViendo(null); setError('') }, [plan.codigo])
  // El simulador usa el formulario del plan: se vuelve a pedir solo si cambian sus campos.
  const firmaCampos = plan.campos.map(c => `${c.campo}:${c.requerido}:${c.visible}`).join()
  useEffect(() => {
    api.obtenerFormularioAdmin(plan.codigo).then(setFormulario).catch(() => setFormulario(null))
  }, [plan.codigo, firmaCampos])

  const opcionales = plan.campos.filter(pc => !pc.requerido || !pc.visible).map(pc => pc.campo)
  const camposPlan = plan.campos.map(pc => catalogo.campos.find(c => c.codigo === pc.campo)).filter((c): c is CampoDef => !!c)
  const erroresPaso = typeof error === 'object' ? error.campos : {}

  const ejecutar = async (que: string, accion: () => Promise<void>) => {
    setOcupado(que); setError('')
    try { await accion(); return true } catch (e) { setError(leerError(e, 'No pudimos completar la acción.')); return false } finally { setOcupado(null) }
  }
  const cambiar = (nuevos: TarifaPaso[]) => { setPasos(nuevos); setSucio(true); setSimulacion(null) }

  const guardar = () => ejecutar('guardar', async () => {
    if (!guardado) return
    await api.guardarPasos(plan.codigo, guardado.numero, pasos)
    setSucio(false); await alRecargar()
  })
  useCambiosSinGuardar('cp-tarifa', sucio, guardar)

  const nuevoBorrador = (desde?: number) => ejecutar('borrador', async () => {
    const b = await api.crearBorrador(plan.codigo, desde)
    await alRecargar()
    toast(`Borrador v${b.numero} creado${desde ? ` a partir de la v${desde}` : ''}.`, 'exito')
  })
  const descartar = () => ejecutar('descartar', async () => {
    if (!guardado) return
    await api.descartarBorrador(plan.codigo, guardado.numero)
    setSucio(false); await alRecargar()
    toast('Borrador descartado.', 'exito')
  })
  const probar = () => ejecutar('simular', async () => {
    if (!guardado) return
    if (sucio) { await api.guardarPasos(plan.codigo, guardado.numero, pasos); setSucio(false); await alRecargar() }
    setSimulacion(await api.simular(plan.codigo, guardado.numero, prueba))
  })
  const confirmarPublicar = async () => {
    if (!guardado || !publicando) return
    const ok = await ejecutar('publicar', async () => {
      if (sucio) { await api.guardarPasos(plan.codigo, guardado.numero, pasos); setSucio(false) }
      await api.publicar(plan.codigo, guardado.numero, publicando.desde || null, publicando.hasta || null)
      await alRecargar()
      toast(`Tarifa v${guardado.numero} publicada. El Cotizador Público ya la usa.`, 'exito')
    })
    setPublicando(null)
    if (!ok) await alRecargar()
  }

  const mover = (i: number, d: -1 | 1) => { const c = [...pasos];[c[i], c[i + d]] = [c[i + d], c[i]]; cambiar(c) }
  const vista = plan.tarifas.find(t => t.numero === viendo)
  const versiones = [...plan.tarifas].sort((a, b) => b.numero - a.numero)

  return (
    <div className="mcp-tarifas">
      <AvisoError error={error} />

      <section aria-labelledby="t-versiones">
        <div className="mcp-titulo-seccion">
          <h2 id="t-versiones">Versiones de tarifa</h2>
          {!guardado && <Boton cargando={ocupado === 'borrador'} onClick={() => void nuevoBorrador()}>＋ Nueva versión</Boton>}
        </div>
        {versiones.length === 0
          ? <p className="texto-suave">Este plan todavía no tiene tarifa. Crea una versión, agrega sus pasos y publícala.</p>
          : (
            <div className="tabla-simple-envoltura">
              <table className="tabla-simple">
                <thead><tr><th>Versión</th><th>Estado</th><th>Vigencia</th><th>Publicada</th><th><span className="solo-lectores">Acciones</span></th></tr></thead>
                <tbody>
                  {versiones.map((v: TarifaVersion) => (
                    <tr key={v.numero}>
                      <td>v{v.numero}</td>
                      <td><Insignia tono={ESTADOS[v.estado].tono}>{ESTADOS[v.estado].texto}</Insignia></td>
                      <td>{v.estado === 'Borrador' ? '—' : `${fecha(v.vigenciaDesde)} → ${v.vigenciaHasta ? fecha(v.vigenciaHasta) : 'sin fin'}`}</td>
                      <td>{v.publicadaEn ? `${fecha(v.publicadaEn)} · ${v.publicadaPor ?? ''}` : '—'}</td>
                      <td className="mcp-acciones-fila">
                        {v.estado !== 'Borrador' && <Boton variante="texto" aria-expanded={viendo === v.numero} onClick={() => setViendo(viendo === v.numero ? null : v.numero)}>{viendo === v.numero ? 'Ocultar' : 'Ver pasos'}</Boton>}
                        {v.estado !== 'Borrador' && !guardado && <Boton variante="texto" disabled={!!ocupado} onClick={() => void nuevoBorrador(v.numero)}>Duplicar como borrador</Boton>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        {vista && (
          <ol className="mcp-resumen" aria-label={`Pasos de la versión ${vista.numero}`}>
            {vista.pasos.map(p => <li key={p.orden}><strong>{p.descripcion}</strong> <span className="texto-suave">— {resumenPaso(p, catalogo)}</span></li>)}
          </ol>
        )}
      </section>

      {guardado && (
        <section aria-labelledby="t-borrador" className="mcp-borrador">
          <div className="mcp-titulo-seccion">
            <h2 id="t-borrador">Borrador v{guardado.numero} {sucio && <Insignia tono="advertencia">Sin guardar</Insignia>}</h2>
          </div>
          <p className="texto-suave">Los pasos se aplican de arriba hacia abajo. Nada cambia para el público hasta que publiques.</p>
          {camposPlan.length === 0 && <p className="campo-mensaje-error">Agrega primero los campos del plan (pestaña «Campos»): la tarifa solo puede usar campos del formulario.</p>}

          {pasos.map((p, i) => (
            <EditorPaso key={i} paso={p} indice={i} total={pasos.length} catalogo={catalogo} campos={camposPlan} opcionales={opcionales} error={erroresPaso[`pasos[${i}]`]}
              alCambiar={x => cambiar(pasos.map((y, j) => (j === i ? x : y)))} alQuitar={() => cambiar(pasos.filter((_, j) => j !== i))} alMover={d => mover(i, d)} />
          ))}

          <div className="mcp-agregar" role="group" aria-label="Agregar paso">
            <span className="texto-suave">Agregar paso:</span>
            {(Object.keys(NOMBRES_PASO) as TipoPaso[]).map(t => <Boton key={t} variante="secundario" onClick={() => cambiar([...pasos, pasoNuevo(t)])}>＋ {NOMBRES_PASO[t]}</Boton>)}
          </div>

          <div className="acciones-paso">
            <Boton variante="texto" cargando={ocupado === 'descartar'} disabled={!!ocupado} onClick={() => void descartar()}>Descartar borrador</Boton>
            <Boton variante="secundario" className="empuja" cargando={ocupado === 'guardar'} disabled={!sucio || !!ocupado} onClick={() => void guardar()}>Guardar borrador</Boton>
            <Boton disabled={!!ocupado} onClick={() => setPublicando({ desde: hoyIso(), hasta: '' })}>Publicar…</Boton>
          </div>

          <div className="tarjeta mcp-simulador">
            <h3>Simulador</h3>
            <p className="texto-suave">Prueba el borrador con datos de ejemplo antes de publicarlo (si hay cambios, se guardan primero).</p>
            {formulario && <FormularioDinamico campos={formulario.campos} valores={prueba} errores={{}} alCambiar={(c, v) => { setPrueba(x => ({ ...x, [c]: v })); setSimulacion(null) }} />}
            <div className="acciones-paso"><Boton className="empuja" variante="secundario" cargando={ocupado === 'simular'} disabled={!!ocupado} onClick={() => void probar()}>Simular</Boton></div>
            {simulacion && (
              <dl className="resumen-prima mcp-simulacion" aria-label="Resultado de la simulación">
                {simulacion.desglose.map(l => <div key={l.orden}><dt>{l.descripcion}</dt><dd>{dinero(l.monto, m)}</dd></div>)}
                <div className="total"><dt>Total</dt><dd>{dinero(simulacion.total, m)}</dd></div>
              </dl>
            )}
          </div>
        </section>
      )}

      {publicando && guardado && (
        <Modal titulo={`Publicar la tarifa v${guardado.numero}`} alCerrar={() => setPublicando(null)} acciones={<>
          <Boton variante="texto" onClick={() => setPublicando(null)}>Cancelar</Boton>
          <Boton cargando={ocupado === 'publicar'} onClick={() => void confirmarPublicar()}>Publicar</Boton>
        </>}>
          <p>Desde la fecha de inicio, el Cotizador Público calculará con esta versión. La versión publicada actual pasa a histórica.</p>
          <div className="rejilla-cp">
            <Campo etiqueta="Vigente desde" type="date" required value={publicando.desde} onChange={e => setPublicando({ ...publicando, desde: e.target.value })} />
            <Campo etiqueta="Vigente hasta (opcional)" type="date" min={publicando.desde} value={publicando.hasta} onChange={e => setPublicando({ ...publicando, hasta: e.target.value })} />
          </div>
        </Modal>
      )}
    </div>
  )
}
