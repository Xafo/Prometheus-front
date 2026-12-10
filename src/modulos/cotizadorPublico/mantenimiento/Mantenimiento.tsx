import { useCallback, useEffect, useRef, useState } from 'react'
import { AvisoError, Boton, Esqueleto, Insignia, Modal, Selector, useCambios, useToast } from '../../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../../compartido/api/errores'
import * as api from './api'
import { CamposPlan } from './CamposPlan'
import { ConstructorTarifas } from './ConstructorTarifas'
import { CamposDatosPlan, DatosPlan } from './DatosPlan'
import { codigoDesde, type Catalogo, type DatosPlan as Datos, type PaquetePlan, type Plan, type PlanResumen } from './tipos'
import '../cotizadorPublico.css'
import './mantenimiento.css'

type Pestana = 'tarifas' | 'campos' | 'plan'
const PESTANAS: [Pestana, string][] = [['tarifas', 'Tarifas'], ['campos', 'Campos'], ['plan', 'Datos del plan']]
const planVacio: Datos = { codigo: '', nombre: '', descripcion: null, activo: false, agrupador: null, moneda: 'L' }

/** Descarga un objeto como archivo .json (respaldo de un plan). */
function descargarJson(nombre: string, datos: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Mantenimiento Cotizador Público (D-23): planes, campos del formulario, agrupadores y versiones de tarifa.
 * Todo se guarda en los archivos JSON del servidor; nada toca Oracle. Solo para los administradores de appsettings.
 */
export default function Mantenimiento() {
  const toast = useToast()
  const { confirmar } = useCambios()
  const [planes, setPlanes] = useState<PlanResumen[] | null>(null)
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null)
  const [codigo, setCodigo] = useState('')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [pestana, setPestana] = useState<Pestana>('tarifas')
  const [error, setError] = useState<ErrorMostrable>('')
  const [creando, setCreando] = useState<Datos | null>(null)
  const [errorCrear, setErrorCrear] = useState<ErrorMostrable>('')
  const [importando, setImportando] = useState<{ paquete: PaquetePlan; reemplazar: boolean; error: ErrorMostrable } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)

  const cargarPlanes = useCallback(async () => {
    const p = await api.obtenerPlanes(); setPlanes(p); return p
  }, [])
  const cargarCatalogo = useCallback(async () => setCatalogo(await api.obtenerCatalogo()), [])
  const cargarPlan = useCallback(async (c: string) => { const p = await api.obtenerPlan(c); setPlan(p); void cargarPlanes(); return p }, [cargarPlanes])

  const inicio = useCallback(() => {
    setError('')
    Promise.all([cargarPlanes(), cargarCatalogo()])
      .then(([p]) => setCodigo(c => c || p[0]?.codigo || ''))
      .catch(e => setError(leerError(e, 'No pudimos cargar la configuración del Cotizador Público.')))
  }, [cargarPlanes, cargarCatalogo])
  useEffect(inicio, [inicio])

  useEffect(() => {
    if (!codigo) { setPlan(null); return }
    setPlan(null)
    api.obtenerPlan(codigo).then(setPlan).catch(e => setError(leerError(e, 'No pudimos abrir el plan.')))
  }, [codigo])

  const elegir = (c: string) => { if (c && c !== codigo) confirmar(() => { setCodigo(c); setPestana('tarifas') }) }

  const crearPlan = async () => {
    if (!creando) return
    setOcupado(true); setErrorCrear('')
    try {
      const p = await api.crearPlan({ ...creando, codigo: codigoDesde(creando.codigo || creando.nombre) })
      setCreando(null); await cargarPlanes(); setCodigo(p.codigo); setPestana('campos')
      toast(`Plan «${p.nombre}» creado. Agrega sus campos y luego su tarifa.`, 'exito')
    } catch (e) { setErrorCrear(leerError(e, 'No pudimos crear el plan.')) } finally { setOcupado(false) }
  }

  const exportar = async () => {
    if (!plan) return
    try { descargarJson(`cotizador-publico-${plan.codigo}.json`, await api.exportarPlan(plan.codigo)) }
    catch (e) { setError(leerError(e, 'No pudimos exportar el plan.')) }
  }
  const leerArchivo = async (f: File | undefined) => {
    if (!f) return
    try {
      const paquete = JSON.parse(await f.text()) as PaquetePlan
      if (!paquete?.plan?.codigo) throw new Error('sin plan')
      setImportando({ paquete, reemplazar: false, error: '' })
    } catch { setError('El archivo no es un plan exportado del Cotizador Público.') }
    finally { if (archivo.current) archivo.current.value = '' }
  }
  const importar = async () => {
    if (!importando) return
    setOcupado(true)
    try {
      const p = await api.importarPlan(importando.paquete, importando.reemplazar)
      setImportando(null); await Promise.all([cargarPlanes(), cargarCatalogo()])
      if (p.codigo === codigo) await cargarPlan(p.codigo); else setCodigo(p.codigo)
      toast(`Plan «${p.nombre}» importado.`, 'exito')
    } catch (e) { setImportando(i => i && { ...i, error: leerError(e, 'No pudimos importar el plan.') }) } finally { setOcupado(false) }
  }

  const resumen = planes?.find(p => p.codigo === codigo)
  const yaExiste = importando && planes?.some(p => p.codigo.toUpperCase() === importando.paquete.plan.codigo.toUpperCase())

  return (
    <div className="pagina-mcp">
      <div className="cp-encabezado mcp-encabezado">
        <div>
          <h1>Mantenimiento Cotizador Público</h1>
          <p className="texto-suave">Planes, datos que se piden y tarifas del Cotizador Público. Se guarda en el servidor del portal, no en Oracle.</p>
        </div>
        <div className="mcp-acciones-encabezado">
          <Boton variante="texto" onClick={() => archivo.current?.click()}>Importar…</Boton>
          <Boton variante="secundario" disabled={!plan} onClick={() => void exportar()}>Exportar plan</Boton>
          <Boton onClick={() => confirmar(() => { setErrorCrear(''); setCreando(planVacio) })}>＋ Nuevo plan</Boton>
          <input ref={archivo} type="file" accept="application/json,.json" hidden aria-label="Archivo del plan a importar" onChange={e => void leerArchivo(e.target.files?.[0])} />
        </div>
      </div>
      <AvisoError error={error} alReintentar={!planes ? inicio : undefined} />

      {!planes || !catalogo ? (!error && <Esqueleto alto={200} />) : (
        <div className="tarjeta tarjeta-marca mcp">
          <div className="mcp-cabecera">
            <Selector etiqueta="Plan" valor={codigo} alCambiar={elegir} placeholder={planes.length ? 'Elige un plan…' : 'Todavía no hay planes'}
              opciones={planes.map(p => ({ codigo: p.codigo, descripcion: `${p.nombre} (${p.codigo})` }))} />
            {resumen && (
              <div className="mcp-estado" aria-label="Estado del plan">
                <Insignia tono={resumen.activo ? 'exito' : 'neutra'}>{resumen.activo ? 'Disponible' : 'Oculto'}</Insignia>
                <Insignia tono={resumen.versionVigente ? 'info' : 'advertencia'}>{resumen.versionVigente ? `Tarifa vigente v${resumen.versionVigente}` : 'Sin tarifa vigente'}</Insignia>
                {resumen.borrador && <Insignia tono="advertencia">Borrador v{resumen.borrador}</Insignia>}
                {resumen.agrupador && <span className="ceja">{catalogo.agrupadores.find(a => a.codigo === resumen.agrupador)?.nombre ?? resumen.agrupador}</span>}
              </div>
            )}
          </div>

          {codigo && (
            <>
              <div className="pestanas" role="tablist" aria-label="Secciones del plan">
                {PESTANAS.map(([id, t]) => (
                  <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={pestana === id} aria-controls="panel-mcp"
                    className={`pestana${pestana === id ? ' activa' : ''}`} onClick={() => pestana !== id && confirmar(() => setPestana(id))}>{t}</button>
                ))}
              </div>
              <div id="panel-mcp" role="tabpanel" aria-labelledby={`tab-${pestana}`}>
                {!plan ? <Esqueleto alto={200} /> : <>
                  {pestana === 'tarifas' && <ConstructorTarifas plan={plan} catalogo={catalogo} alRecargar={() => cargarPlan(plan.codigo)} />}
                  {pestana === 'campos' && <CamposPlan plan={plan} catalogo={catalogo} alRecargar={() => cargarPlan(plan.codigo)} alCatalogo={cargarCatalogo} />}
                  {pestana === 'plan' && <DatosPlan plan={plan} catalogo={catalogo} alRecargar={() => cargarPlan(plan.codigo)} alCatalogo={cargarCatalogo} />}
                </>}
              </div>
            </>
          )}
        </div>
      )}

      {creando && catalogo && (
        <Modal titulo="Nuevo plan" alCerrar={() => setCreando(null)} acciones={<>
          <Boton variante="texto" onClick={() => setCreando(null)}>Cancelar</Boton>
          <Boton cargando={ocupado} disabled={!creando.nombre.trim()} onClick={() => void crearPlan()}>Crear plan</Boton>
        </>}>
          <p className="texto-suave">Se crea oculto y sin tarifa: no aparece en el Cotizador Público hasta que lo marques como disponible y publiques su tarifa.</p>
          <AvisoError error={typeof errorCrear === 'object' && Object.keys(errorCrear.campos).length ? '' : errorCrear} />
          <CamposDatosPlan conCodigo datos={creando} catalogo={catalogo} errores={typeof errorCrear === 'object' ? errorCrear.campos : {}}
            alCambiar={setCreando} />
        </Modal>
      )}

      {importando && (
        <Modal titulo={`Importar «${importando.paquete.plan.nombre}»`} alCerrar={() => setImportando(null)} acciones={<>
          <Boton variante="texto" onClick={() => setImportando(null)}>Cancelar</Boton>
          <Boton cargando={ocupado} disabled={!!yaExiste && !importando.reemplazar} onClick={() => void importar()}>Importar</Boton>
        </>}>
          <AvisoError error={importando.error} />
          <p>Plan <strong>{importando.paquete.plan.codigo}</strong> con {importando.paquete.plan.campos.length} campos y {importando.paquete.plan.tarifas.length} versiones de tarifa.
            Los campos, listas y agrupadores que falten se agregan al catálogo; los que ya existen se conservan.</p>
          {yaExiste && (
            <label className="mcp-check">
              <input type="checkbox" checked={importando.reemplazar} onChange={e => setImportando({ ...importando, reemplazar: e.target.checked })} />
              Ya existe un plan con ese código: reemplazarlo (se pierde su configuración actual)
            </label>
          )}
        </Modal>
      )}
    </div>
  )
}
