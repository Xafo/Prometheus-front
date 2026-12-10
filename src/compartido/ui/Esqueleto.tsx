export function Esqueleto({ ancho = '100%', alto = 16 }: { ancho?: string | number; alto?: number }) {
  return <div className="esqueleto" style={{ width: ancho, height: alto }} aria-hidden="true" />
}
