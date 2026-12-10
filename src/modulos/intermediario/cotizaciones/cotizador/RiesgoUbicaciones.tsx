import { useEffect, useState } from 'react'
import { AvisoError, Boton, Campo, Esqueleto, Modal, Selector } from '../../../../compartido/ui'
import { agregarUbicacion, borrarUbicaciones, listarUbicaciones, obtenerCiudades, obtenerDepartamentos, obtenerMunicipios, obtenerZonas, obtenerZonasSismicas } from './api'
import { leerError, type ErrorMostrable } from './errores'
import { PAIS_HONDURAS, type NuevaUbicacion, type Opcion, type Ubicacion } from './tipos'

type Texto = 'calle' | 'edificio' | 'numero' | 'apartamento' | 'sector' | 'manzana' | 'lote' | 'complemento'
const ETIQUETAS: [Texto, string][] = [['calle', 'Calle'], ['edificio', 'Edificio'], ['numero', 'Número'], ['apartamento', 'Apartamento'], ['sector', 'Sector'], ['manzana', 'Manzana'], ['lote', 'Lote'], ['complemento', 'Referencia']]

export function RiesgoUbicaciones({ idepol, certificado }: { idepol: number; certificado: number }) {
  const [items, setItems] = useState<Ubicacion[] | null>(null)
  const [error, setError] = useState<ErrorMostrable>('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [deptos, setDeptos] = useState<Opcion[]>([])
  const [ciudades, setCiudades] = useState<Opcion[]>([])
  const [municipios, setMunicipios] = useState<Opcion[]>([])
  const [zonas, setZonas] = useState<Opcion[]>([])
  const [sismicas, setSismicas] = useState<Opcion[]>([])
  const [f, setF] = useState({ departamento: '', ciudad: '', municipio: '', colonia: '', zonaSismica: '', latitud: '', longitud: '' } as Record<string, string>)
  const [t, setT] = useState<Record<Texto, string>>({ calle: '', edificio: '', numero: '', apartamento: '', sector: '', manzana: '', lote: '', complemento: '' })

  useEffect(() => {
    let vivo = true
    listarUbicaciones(idepol, certificado).then(x => vivo && setItems(x)).catch(e => vivo && setError(leerError(e)))
    obtenerDepartamentos(PAIS_HONDURAS).then(x => vivo && setDeptos(x)).catch(() => {})
    return () => { vivo = false }
  }, [idepol, certificado])

  const avisar = (e: unknown) => setError(leerError(e))
  const elegirDepto = (v: string) => {
    setF(x => ({ ...x, departamento: v, ciudad: '', municipio: '', colonia: '', zonaSismica: '' }))
    setCiudades([]); setMunicipios([]); setZonas([]); setSismicas([])
    if (v) obtenerCiudades(PAIS_HONDURAS, v).then(setCiudades).catch(avisar)
  }
  const elegirCiudad = (v: string) => {
    setF(x => ({ ...x, ciudad: v, municipio: '', colonia: '', zonaSismica: '' }))
    setMunicipios([]); setZonas([]); setSismicas([])
    if (v) {
      obtenerMunicipios(PAIS_HONDURAS, f.departamento, v).then(setMunicipios).catch(avisar)
      obtenerZonasSismicas(PAIS_HONDURAS, f.departamento, v).then(s => { setSismicas(s); if (s.length === 1) setF(x => ({ ...x, zonaSismica: s[0].codigo })) }).catch(avisar)
    }
  }
  const elegirMunicipio = (v: string) => {
    setF(x => ({ ...x, municipio: v, colonia: '' })); setZonas([])
    if (v) obtenerZonas(PAIS_HONDURAS, f.departamento, f.ciudad, v).then(setZonas).catch(avisar)
  }

  const agregar = async () => {
    const e: Record<string, string> = {}
    if (!f.departamento) e.departamento = 'Elige el departamento.'
    const lat = f.latitud.trim(), lon = f.longitud.trim()
    if ((lat && !lon) || (!lat && lon)) e.coordenadas = 'Escribe latitud y longitud.'
    else if (lat && (Number.isNaN(Number(lat)) || Number.isNaN(Number(lon)))) e.coordenadas = 'Usa números con punto decimal (p. ej. 14.0723 y -87.1921).'
    setErrores(e)
    if (Object.keys(e).length) return
    const cuerpo: NuevaUbicacion = {
      pais: PAIS_HONDURAS, departamento: f.departamento, ciudad: f.ciudad || undefined, municipio: f.municipio || undefined, zonaSismica: f.zonaSismica || undefined,
      colonia: f.colonia || undefined, ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.trim() || undefined])),
      coordenadas: lat ? { latitud: Number(lat), longitud: Number(lon) } : undefined,
    }
    setOcupado(true); setError('')
    try {
      setItems(await agregarUbicacion(idepol, certificado, cuerpo))
      setF({ departamento: '', ciudad: '', municipio: '', colonia: '', zonaSismica: '', latitud: '', longitud: '' })
      setT({ calle: '', edificio: '', numero: '', apartamento: '', sector: '', manzana: '', lote: '', complemento: '' })
      setCiudades([]); setMunicipios([]); setZonas([]); setSismicas([])
    } catch (err) { const r = leerError(err); setError(r); setErrores(r.campos) } finally { setOcupado(false) }
  }

  const borrar = async () => {
    setOcupado(true)
    try { setItems(await borrarUbicaciones(idepol, certificado)); setConfirmar(false) } catch (err) { avisar(err); setConfirmar(false) } finally { setOcupado(false) }
  }

  const desc = (lista: Opcion[], c: string) => lista.find(o => o.codigo === c)?.descripcion ?? c
  return (
    <div>
      <AvisoError error={error} />
      {!items ? <Esqueleto alto={60} /> : items.length > 0 ? (
        <>
          <ul className="lista-simple" aria-label="Ubicaciones registradas">
            {items.map(u => (
              <li key={u.id}>
                <strong>{[u.calle, u.edificio, u.numero].filter(Boolean).join(' ') || 'Ubicación'}</strong>
                <span className="texto-suave sub">{[desc(deptos, u.departamento), u.ciudad, u.municipio, u.colonia].filter(Boolean).join(' · ')}{u.zonaSismica ? ` · Zona sísmica ${u.zonaSismica}` : ''}</span>
              </li>
            ))}
          </ul>
          <Boton variante="texto" onClick={() => setConfirmar(true)}>Quitar ubicaciones</Boton>
        </>
      ) : <p className="texto-suave">Aún no agregas ubicaciones para este certificado.</p>}

      <h4>Agregar ubicación</h4>
      <div className="rejilla">
        <Selector etiqueta="Departamento" opciones={deptos} valor={f.departamento} alCambiar={elegirDepto} error={errores.departamento} />
        <Selector etiqueta="Ciudad" opciones={ciudades} valor={f.ciudad} alCambiar={elegirCiudad} disabled={!f.departamento} />
        <Selector etiqueta="Municipio" opciones={municipios} valor={f.municipio} alCambiar={elegirMunicipio} disabled={!f.ciudad} />
        <Selector etiqueta="Colonia / zona" opciones={zonas} valor={f.colonia} alCambiar={v => setF(x => ({ ...x, colonia: v }))} disabled={!f.municipio} />
        <Selector etiqueta="Zona sísmica" opciones={sismicas} valor={f.zonaSismica} alCambiar={v => setF(x => ({ ...x, zonaSismica: v }))} disabled={!f.ciudad} />
        {ETIQUETAS.map(([k, e]) => <Campo key={k} etiqueta={e} maxLength={100} value={t[k]} error={errores[k]} onChange={ev => setT(x => ({ ...x, [k]: ev.target.value }))} />)}
        <Campo etiqueta="Latitud (opcional)" inputMode="decimal" value={f.latitud} onChange={e => setF(x => ({ ...x, latitud: e.target.value }))} />
        <Campo etiqueta="Longitud (opcional)" inputMode="decimal" value={f.longitud} error={errores.coordenadas} onChange={e => setF(x => ({ ...x, longitud: e.target.value }))} />
      </div>
      <Boton variante="secundario" cargando={ocupado} onClick={agregar}>Agregar ubicación</Boton>

      {confirmar && (
        <Modal titulo="Quitar ubicaciones" alCerrar={() => setConfirmar(false)} acciones={<><Boton variante="texto" onClick={() => setConfirmar(false)}>Cancelar</Boton><Boton cargando={ocupado} onClick={borrar}>Quitar</Boton></>}>
          <p>Se quitarán todas las ubicaciones del certificado {certificado}. Esta acción no se puede deshacer.</p>
        </Modal>
      )}
    </div>
  )
}
