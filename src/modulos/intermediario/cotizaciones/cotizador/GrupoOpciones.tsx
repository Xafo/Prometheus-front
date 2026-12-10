import type { Opcion } from './tipos'

/** Pocas opciones excluyentes: botones en vez de lista desplegable (un clic en vez de dos). */
export function GrupoOpciones({ etiqueta, opciones, valor, alCambiar, error }: {
  etiqueta: string; opciones: Opcion[]; valor: string; alCambiar: (v: string) => void; error?: string
}) {
  return (
    <div className={`campo${error ? ' campo-error' : ''}`}>
      <span className="etiqueta-grupo" id={`g-${etiqueta}`}>{etiqueta}</span>
      <div className="opciones opciones-compactas" role="radiogroup" aria-labelledby={`g-${etiqueta}`}>
        {opciones.map(o => (
          <button key={o.codigo} type="button" role="radio" aria-checked={valor === o.codigo}
            className={`opcion${valor === o.codigo ? ' elegida' : ''}`} onClick={() => alCambiar(o.codigo)}>
            {o.descripcion}
          </button>
        ))}
      </div>
      {error && <span className="campo-mensaje-error" role="alert">{error}</span>}
    </div>
  )
}
