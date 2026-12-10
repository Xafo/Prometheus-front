import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ErrorApi } from '../../../../compartido/api/cliente'
import { AvisoError, Boton, Tarjeta, useToast } from '../../../../compartido/ui'
import { leerError, type ErrorMostrable } from '../../../../compartido/api/errores'
import { descargarPdf, exportarExcel, listarCotizaciones, obtenerCotizacion, obtenerOpciones } from './api'
import { aParametros, desdeParametros, filtrosPorDefecto, TAMANOS } from './filtros'
import { FiltrosBandeja } from './FiltrosBandeja'
import { ModalCorreo } from './ModalCorreo'
import { PanelDetalle } from './PanelDetalle'
import { descargar } from './presentacion'
import { TablaBandeja } from './TablaBandeja'
import type { CampoOrden, Cotizacion, FiltrosBandeja as Filtros, OpcionesFiltro, PaginaCotizaciones } from './tipos'
import './bandeja.css'

export default function Bandeja() {
  const [params, setParams] = useSearchParams()
  const navegar = useNavigate()
  const toast = useToast()
  const hoy = useMemo(() => new Date(), [])
  const filtros = useMemo(() => desdeParametros(params, hoy), [params, hoy])

  const [pagina, setPagina] = useState<PaginaCotizaciones | null>(null)
  const [error, setError] = useState<ErrorMostrable | null>(null)
  const [opciones, setOpciones] = useState<OpcionesFiltro | null>(null)
  const [recarga, setRecarga] = useState(0)
  const [seleccion, setSeleccion] = useState<Cotizacion | null>(null)
  const [correoDe, setCorreoDe] = useState<Cotizacion | null>(null)
  const [generando, setGenerando] = useState<number | null>(null)
  const [exportando, setExportando] = useState(false)

  const cambiar = useCallback((cambios: Partial<Filtros>) => {
    setParams(prev => aParametros({ ...desdeParametros(prev, hoy), ...cambios }, hoy), { replace: true })
  }, [setParams, hoy])

  // Lista: se pide de nuevo al cambiar cualquier filtro; la respuesta vieja se descarta.
  const peticion = useRef(0)
  useEffect(() => {
    const n = ++peticion.current
    setError(null)
    listarCotizaciones(filtros)
      .then(r => { if (n === peticion.current) setPagina(r) })
      .catch(e => {
        if (n !== peticion.current) return
        setPagina(null)
        setError(e instanceof ErrorApi && e.estado === 400 ? 'Revisa el rango de fechas: el máximo es de 12 meses.' : leerError(e, 'No pudimos cargar las cotizaciones.'))
      })
  }, [filtros, recarga])

  // Opciones de plan y punto de servicio: dependen solo del rango.
  useEffect(() => {
    obtenerOpciones(filtros.desde, filtros.hasta).then(setOpciones).catch(() => setOpciones(null))
  }, [filtros.desde, filtros.hasta])

  // Enlace directo ?ver=<n>: abre el detalle aunque la cotización no esté en la página actual.
  const ver = Number(params.get('ver')) || null
  useEffect(() => {
    if (!ver) { setSeleccion(null); return }
    const enPagina = pagina?.elementos.find(c => c.idepol === ver)
    if (enPagina) { setSeleccion(enPagina); return }
    obtenerCotizacion(ver).then(setSeleccion).catch(() => setSeleccion(null))
  }, [ver, pagina])

  const abrir = (c: Cotizacion) => setParams(prev => { const p = new URLSearchParams(prev); p.set('ver', String(c.idepol)); return p }, { replace: true })
  const cerrar = () => setParams(prev => { const p = new URLSearchParams(prev); p.delete('ver'); return p }, { replace: true })

  async function pdf(c: Cotizacion) {
    if (generando !== null) return
    // Se abre la pestaña ya (clic del usuario) para que el bloqueador de ventanas no la frene.
    const ventana = window.open('', '_blank')
    setGenerando(c.idepol)
    try {
      const { blob, nombre } = await descargarPdf(c.idepol)
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      if (ventana) ventana.location.href = url
      descargar(blob, nombre)
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      ventana?.close()
      toast(e instanceof ErrorApi && e.estado === 429 ? 'Demasiadas descargas seguidas. Espera un minuto.' : 'No pudimos generar el PDF. Intenta de nuevo.', 'error')
    } finally {
      setGenerando(null)
    }
  }

  async function excel() {
    setExportando(true)
    try {
      const { blob, nombre } = await exportarExcel(filtros)
      descargar(blob, nombre)
    } catch (e) {
      toast(e instanceof ErrorApi && e.estado === 400 ? 'Hay demasiadas cotizaciones para exportar. Reduce el rango o agrega filtros.' : 'No pudimos exportar a Excel.', 'error')
    } finally {
      setExportando(false)
    }
  }

  const ordenar = (c: CampoOrden) =>
    cambiar(filtros.orden === c ? { desc: !filtros.desc, pagina: 1 } : { orden: c, desc: c !== 'cliente' && c !== 'plan', pagina: 1 })

  const base = filtrosPorDefecto(hoy)
  const hayFiltros = filtros.plan !== '' || filtros.puntoServicio !== '' || filtros.texto !== '' || filtros.preset !== base.preset
  const total = pagina?.total ?? 0
  const desde = total === 0 ? 0 : (filtros.pagina - 1) * filtros.tamano + 1
  const hasta = Math.min(total, filtros.pagina * filtros.tamano)
  const paginas = Math.max(1, Math.ceil(total / filtros.tamano))

  return (
    <>
      <div className="bandeja-titulo">
        <div>
          <h1>Bandeja de cotizaciones</h1>
          <p className="texto-suave">Las cotizaciones que creaste, con su estado y prima.</p>
        </div>
        <div className="bandeja-acciones">
          <Boton variante="secundario" onClick={excel} cargando={exportando} disabled={total === 0}>Exportar a Excel</Boton>
          <Boton onClick={() => navegar('/intermediario/cotizaciones/cotizador')}>Nueva cotización</Boton>
        </div>
      </div>

      <FiltrosBandeja filtros={filtros} opciones={opciones} alCambiar={cambiar} alLimpiar={() => setParams({}, { replace: true })} hayFiltros={hayFiltros} />

      <AvisoError error={error} alReintentar={() => setRecarga(n => n + 1)} />

      {pagina && pagina.total === 0 && !error ? (
        <Tarjeta className="vacio">
          <h2>{hayFiltros ? 'No hay cotizaciones con estos filtros' : 'Aún no tienes cotizaciones en este periodo'}</h2>
          <p className="texto-suave">{hayFiltros ? 'Prueba con otro rango de fechas o limpia los filtros.' : 'Cuando crees una cotización aparecerá aquí.'}</p>
          {hayFiltros && <Boton variante="secundario" onClick={() => setParams({}, { replace: true })}>Limpiar filtros</Boton>}
        </Tarjeta>
      ) : (
        !error && (
          <>
            <TablaBandeja filas={pagina?.elementos ?? null} orden={filtros.orden} desc={filtros.desc} alOrdenar={ordenar}
              generando={generando} alVer={abrir} alPdf={pdf} alCorreo={setCorreoDe}
              alContinuar={c => navegar(`/intermediario/cotizaciones/cotizador?idepol=${c.idepol}`)} />
            {pagina && (
              <nav className="paginacion" aria-label="Paginación">
                <span className="texto-suave">{desde}–{hasta} de {total}</span>
                <label className="filtro">Filas
                  <select value={filtros.tamano} onChange={e => cambiar({ tamano: Number(e.target.value), pagina: 1 })}>
                    {TAMANOS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
                <Boton variante="secundario" disabled={filtros.pagina <= 1} onClick={() => cambiar({ pagina: filtros.pagina - 1 })}>Anterior</Boton>
                <span>Página {filtros.pagina} de {paginas}</span>
                <Boton variante="secundario" disabled={filtros.pagina >= paginas} onClick={() => cambiar({ pagina: filtros.pagina + 1 })}>Siguiente</Boton>
              </nav>
            )}
          </>
        )
      )}

      {seleccion && (
        <PanelDetalle cotizacion={seleccion} alCerrar={cerrar} generando={generando === seleccion.idepol}
          alPdf={() => pdf(seleccion)} alCorreo={() => setCorreoDe(seleccion)}
          alContinuar={() => navegar(`/intermediario/cotizaciones/cotizador?idepol=${seleccion.idepol}`)} />
      )}
      {correoDe && (
        <ModalCorreo cotizacion={correoDe} alCerrar={() => setCorreoDe(null)}
          alEnviado={correo => { setCorreoDe(null); toast(`Cotización ${correoDe.idepol} enviada a ${correo}`, 'exito') }} />
      )}
    </>
  )
}
