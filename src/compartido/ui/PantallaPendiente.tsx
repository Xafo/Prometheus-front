import { Tarjeta } from './Tarjeta'
import { Insignia } from './Insignia'

export function PantallaPendiente({ titulo, fase }: { titulo: string; fase: string }) {
  return (
    <>
      <h1>{titulo}</h1>
      <Tarjeta>
        <p><Insignia tono="info">En construcción · {fase}</Insignia></p>
        <p className="texto-suave">Esta pantalla se está migrando desde el portal anterior.</p>
      </Tarjeta>
    </>
  )
}
