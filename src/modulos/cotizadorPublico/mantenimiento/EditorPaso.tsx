import { Boton } from '../../../compartido/ui'
import type { Catalogo, CampoDef, FilaTabla, TarifaPaso, TipoPaso } from './tipos'
import { ACCIONES, BASES, OPERADORES } from './tipos'

export const NOMBRES_PASO: Record<TipoPaso, string> = {
  TablaTasas: 'Tabla de tasas',
  Rangos: 'Tasa por tramos',
  Condicion: 'Regla condicional',
  Recargo: 'Recargo o descuento fijo',
}

const vacio = (tipoPaso: TipoPaso, descripcion: string): TarifaPaso => ({
  orden: 0, tipoPaso, descripcion, campoLookup: null, campoBase: null, operador: null, valorComparacion: null,
  accion: null, monto: null, aplicaSobre: null, tabla: [],
})

/** Paso nuevo con valores de partida razonables según el tipo. */
export const pasoNuevo = (tipo: TipoPaso): TarifaPaso => ({
  TablaTasas: () => vacio('TablaTasas', 'Prima neta según tabla de tasas'),
  Rangos: () => ({ ...vacio('Rangos', 'Prima neta por tramos'), tabla: [{ clave: null, rangoDesde: 0, rangoHasta: null, tasa: 0 }] }),
  Condicion: () => ({ ...vacio('Condicion', 'Recargo condicional'), operador: 'Igual', accion: 'Sumar', monto: 0, aplicaSobre: 'PrimaNeta' }),
  Recargo: () => ({ ...vacio('Recargo', 'Recargo'), accion: 'Porcentaje', monto: 0, aplicaSobre: 'PrimaNeta' }),
} satisfies Record<TipoPaso, () => TarifaPaso>)[tipo]()

const numero = (v: string) => (v.trim() === '' ? null : Number(v))

type Props = {
  paso: TarifaPaso
  indice: number
  total: number
  catalogo: Catalogo
  /** Campos del formulario del plan: la tarifa solo puede usar estos. */
  campos: CampoDef[]
  /** Códigos de los campos opcionales del plan (una regla sobre ellos puede no aplicar). */
  opcionales?: string[]
  error?: string
  alCambiar: (p: TarifaPaso) => void
  alQuitar: () => void
  alMover: (delta: -1 | 1) => void
}

/** Un paso de la tarifa como una frase en español con espacios para completar, sin fórmulas. */
export function EditorPaso({ paso, indice, total, catalogo, campos, opcionales, error, alCambiar, alQuitar, alMover }: Props) {
  const listas = campos.filter(c => c.tipoDato === 'Lista')
  const numericos = campos.filter(c => c.tipoDato === 'Numero')
  const listaDe = (codigo: string | null) => catalogo.listas.find(l => l.codigo === campos.find(c => c.codigo === codigo)?.lista)
  const listaLookup = listaDe(paso.campoLookup)
  const tipoLookup = campos.find(c => c.codigo === paso.campoLookup)?.tipoDato
  const campoOpcional = !!paso.campoLookup && opcionales?.includes(paso.campoLookup)
  const cambiar = (parcial: Partial<TarifaPaso>) => alCambiar({ ...paso, ...parcial })
  const cambiarFila = (i: number, parcial: Partial<FilaTabla>) => cambiar({ tabla: paso.tabla.map((f, j) => (j === i ? { ...f, ...parcial } : f)) })
  const n = indice + 1

  const elegirCampo = (etiqueta: string, valor: string | null, opciones: CampoDef[], alElegir: (c: string) => void) => (
    <select aria-label={`Paso ${n}: ${etiqueta}`} value={valor ?? ''} onChange={e => alElegir(e.target.value)}>
      <option value="">— elige un campo —</option>
      {opciones.map(c => <option key={c.codigo} value={c.codigo}>{c.etiqueta}</option>)}
    </select>
  )
  const montoYBase = (
    <>
      <input aria-label={`Paso ${n}: monto`} type="number" step="0.0001" className="entrada-corta" value={paso.monto ?? ''} onChange={e => cambiar({ monto: numero(e.target.value) })} />
      {paso.accion === 'Porcentaje' && (
        <> % sobre{' '}
          <select aria-label={`Paso ${n}: sobre`} value={paso.aplicaSobre ?? 'PrimaNeta'} onChange={e => cambiar({ aplicaSobre: e.target.value as TarifaPaso['aplicaSobre'] })}>
            {BASES.map(b => <option key={b.valor} value={b.valor}>{b.texto}</option>)}
          </select>
        </>
      )}
    </>
  )
  const elegirAccion = (
    <select aria-label={`Paso ${n}: acción`} value={paso.accion ?? ''} onChange={e => cambiar({ accion: (e.target.value || null) as TarifaPaso['accion'] })}>
      <option value="">— acción —</option>
      {ACCIONES.map(a => <option key={a.valor} value={a.valor}>{a.texto}</option>)}
    </select>
  )

  return (
    <article className={`paso-mcp${error ? ' con-error' : ''}`} aria-label={`Paso ${n}: ${paso.descripcion || NOMBRES_PASO[paso.tipoPaso]}`}>
      <header className="paso-mcp-encabezado">
        <span className="paso-mcp-num" aria-hidden="true">{n}</span>
        <span className="ceja">{NOMBRES_PASO[paso.tipoPaso]}</span>
        <input aria-label={`Paso ${n}: nombre en el desglose`} className="paso-mcp-titulo" value={paso.descripcion} maxLength={120}
          placeholder="Nombre del paso (aparece en el desglose)" onChange={e => cambiar({ descripcion: e.target.value })} />
        <div className="paso-mcp-acciones">
          <Boton variante="texto" aria-label={`Subir paso ${n}`} disabled={indice === 0} onClick={() => alMover(-1)}>↑</Boton>
          <Boton variante="texto" aria-label={`Bajar paso ${n}`} disabled={indice === total - 1} onClick={() => alMover(1)}>↓</Boton>
          <Boton variante="texto" onClick={alQuitar}>Quitar</Boton>
        </div>
      </header>

      {paso.tipoPaso === 'TablaTasas' && (
        <>
          <p className="frase">
            Según {elegirCampo('campo de la tabla', paso.campoLookup, listas, c => {
              const lista = listaDe(c)
              // Al elegir el campo se arma una fila por opción, conservando las tasas que ya había.
              cambiar({ campoLookup: c || null, tabla: lista ? lista.items.filter(i => i.activo).map(i => ({ clave: i.codigo, rangoDesde: null, rangoHasta: null, tasa: paso.tabla.find(f => f.clave === i.codigo)?.tasa ?? 0 })) : paso.tabla })
            })}, multiplicar {elegirCampo('campo base', paso.campoBase, numericos, c => cambiar({ campoBase: c || null }))} por la tasa de esta tabla:
          </p>
          <table className="tabla-simple tabla-mcp">
            <thead><tr><th>Opción</th><th className="num">Tasa</th></tr></thead>
            <tbody>
              {paso.tabla.length === 0 && <tr><td colSpan={2} className="texto-suave">Elige el campo de opciones para armar la tabla.</td></tr>}
              {paso.tabla.map((f, i) => {
                const etiqueta = listaLookup?.items.find(it => it.codigo === f.clave)?.etiqueta ?? f.clave
                return (
                  <tr key={f.clave ?? i}>
                    <td>{etiqueta}</td>
                    <td className="num"><input aria-label={`Paso ${n}: tasa de ${etiqueta}`} type="number" step="0.0001" min="0" value={f.tasa} onChange={e => cambiarFila(i, { tasa: Number(e.target.value) })} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}

      {paso.tipoPaso === 'Rangos' && (
        <>
          <p className="frase">
            Según {elegirCampo('campo del tramo', paso.campoLookup, numericos, c => cambiar({ campoLookup: c || null, campoBase: paso.campoBase ?? (c || null) }))}, multiplicar{' '}
            {elegirCampo('campo base', paso.campoBase, numericos, c => cambiar({ campoBase: c || null }))} por la tasa del tramo:
          </p>
          <table className="tabla-simple tabla-mcp">
            <thead><tr><th>Desde</th><th>Hasta</th><th className="num">Tasa</th><th><span className="solo-lectores">Acciones</span></th></tr></thead>
            <tbody>
              {paso.tabla.map((f, i) => (
                <tr key={i}>
                  <td><input aria-label={`Paso ${n}: tramo ${i + 1} desde`} type="number" value={f.rangoDesde ?? ''} onChange={e => cambiarFila(i, { rangoDesde: numero(e.target.value) })} /></td>
                  <td><input aria-label={`Paso ${n}: tramo ${i + 1} hasta`} type="number" value={f.rangoHasta ?? ''} placeholder="sin límite" onChange={e => cambiarFila(i, { rangoHasta: numero(e.target.value) })} /></td>
                  <td className="num"><input aria-label={`Paso ${n}: tramo ${i + 1} tasa`} type="number" step="0.0001" min="0" value={f.tasa} onChange={e => cambiarFila(i, { tasa: Number(e.target.value) })} /></td>
                  <td><Boton variante="texto" onClick={() => cambiar({ tabla: paso.tabla.filter((_, j) => j !== i) })}>Quitar</Boton></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Boton variante="texto" onClick={() => {
            const ultimo = paso.tabla.at(-1)
            cambiar({ tabla: [...paso.tabla, { clave: null, rangoDesde: ultimo?.rangoHasta ?? 0, rangoHasta: null, tasa: 0 }] })
          }}>＋ Agregar tramo</Boton>
        </>
      )}

      {paso.tipoPaso === 'Condicion' && (
        <p className="frase">
          Si {elegirCampo('campo de la condición', paso.campoLookup, campos, c => cambiar({ campoLookup: c || null, valorComparacion: null }))}{' '}
          <select aria-label={`Paso ${n}: comparador`} value={paso.operador ?? ''} onChange={e => cambiar({ operador: (e.target.value || null) as TarifaPaso['operador'] })}>
            <option value="">— condición —</option>
            {OPERADORES.map(o => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
          </select>{' '}
          {listaLookup
            ? (
              <select aria-label={`Paso ${n}: valor`} value={paso.valorComparacion ?? ''} onChange={e => cambiar({ valorComparacion: e.target.value || null })}>
                <option value="">— valor —</option>
                {listaLookup.items.map(i => <option key={i.codigo} value={i.codigo}>{i.etiqueta}</option>)}
              </select>
            )
            : tipoLookup === 'Booleano'
              ? (
                <select aria-label={`Paso ${n}: valor`} value={paso.valorComparacion ?? ''} onChange={e => cambiar({ valorComparacion: e.target.value || null })}>
                  <option value="">— valor —</option>
                  <option value="true">Sí</option>
                  <option value="false">No</option>
                </select>
              )
              : <input aria-label={`Paso ${n}: valor`} className="entrada-corta" value={paso.valorComparacion ?? ''}
                type={tipoLookup === 'Numero' ? 'number' : tipoLookup === 'Fecha' ? 'date' : 'text'}
                onChange={e => cambiar({ valorComparacion: e.target.value })} />}
          {campoOpcional && <span className="texto-suave"> (si el cliente no lo llena, la regla no aplica)</span>}
          , entonces {elegirAccion} {montoYBase}
        </p>
      )}

      {paso.tipoPaso === 'Recargo' && <p className="frase">Siempre {elegirAccion} {montoYBase}</p>}

      {paso.accion === 'Porcentaje' && (
        <p className="texto-suave nota-paso">El porcentaje se cobra aparte (como el impuesto) y no cambia la prima neta. Para un descuento o recargo
          sobre la prima, usa «ajustar la prima neta» (0.95 = 5 % menos, 1.10 = 10 % más).</p>
      )}
      {paso.accion === 'Multiplicar' && <p className="texto-suave nota-paso">Ej.: 0.95 = 5 % de descuento, 1.10 = 10 % de recargo. Los pasos siguientes ya usan la prima ajustada.</p>}
      {error && <p className="campo-mensaje-error" role="alert">{error}</p>}
    </article>
  )
}
