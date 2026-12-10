/**
 * Indicador de progreso del asistente. Una sola línea, sin saltos: cada paso ocupa el mismo ancho y su nombre nunca se parte.
 * En móvil se reemplaza por «Paso X de N» con una barra de avance. Los pasos alcanzados se pueden volver a abrir.
 */
export function Pasos({ pasos, actual, alcanzado, desde = 0, alElegir, motivoFijado, etiqueta = "Progreso de la cotización" }: {
  etiqueta?: string
  pasos: string[]
  actual: number
  /** Mayor paso habilitado para navegar (por defecto, el actual). */
  alcanzado?: number
  /** Primer paso al que se puede volver (los anteriores ya no se pueden reabrir). */
  desde?: number
  alElegir?: (indice: number) => void
  /** Explicación de por qué los pasos anteriores a `desde` ya no se pueden abrir (se muestran con candado). */
  motivoFijado?: string
}) {
  const tope = alcanzado ?? actual
  return (
    <nav aria-label={etiqueta} className="pasos-envoltura">
      <ol className="pasos" style={{ gridTemplateColumns: `repeat(${pasos.length}, minmax(0, 1fr))` }}>
        {pasos.map((p, i) => {
          const estado = i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente'
          const navegable = !!alElegir && i >= desde && i <= tope && i !== actual
          const fijado = i < desde && !!motivoFijado
          const contenido = (
            <>
              <span className="paso-num" aria-hidden="true">{fijado ? <Candado /> : i < actual ? '✓' : i + 1}</span>
              <span className="paso-texto">{p}</span>
            </>
          )
          return (
            <li key={p} className={`paso paso-${estado}`} aria-current={i === actual ? 'step' : undefined}>
              {navegable
                ? <button type="button" className="paso-boton" onClick={() => alElegir(i)} aria-label={`Volver a ${p}`}>{contenido}</button>
                : <span className={`paso-boton${fijado ? ' paso-fijado' : ''}`} title={fijado ? motivoFijado : undefined}>{contenido}</span>}
            </li>
          )
        })}
      </ol>
      <div className="pasos-movil" aria-hidden="true">
        <span>Paso {actual + 1} de {pasos.length} · <strong>{pasos[actual]}</strong></span>
        <span className="pasos-barra"><span style={{ width: `${((actual + 1) / pasos.length) * 100}%` }} /></span>
      </div>
    </nav>
  )
}

function Candado() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1a3.5 3.5 0 0 0-3.5 3.5V7H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1Zm2 6H6V4.5a2 2 0 1 1 4 0V7Z" />
    </svg>
  )
}
