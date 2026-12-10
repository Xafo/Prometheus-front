import type { ManifiestoModulo } from './tipos'
import { manifiestoCotizaciones } from './intermediario/cotizaciones/manifiesto'
import { manifiestoCotizadorPublico } from './cotizadorPublico/manifiesto'
import { manifiestoGestiones } from './intermediario/gestiones/manifiesto'

import { manifiestoEmisor } from './intermediario/emisor/manifiesto'
export const manifiestos: ManifiestoModulo[] = [manifiestoEmisor, manifiestoGestiones, manifiestoCotizaciones, manifiestoCotizadorPublico]
