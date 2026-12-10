import { lazy } from 'react'
import type { ManifiestoModulo } from '../../tipos'
import { RUTA_MI_STATUS } from './rutas'

/** «Mi Status»: pantalla propia del portal, suelta al inicio del menú y para todos los intermediarios. */
export const manifiestoGestiones: ManifiestoModulo = {
  perfil: 'PORTAL',
  nombre: 'Gestiones',
  pantallas: [
    {
      ruta: RUTA_MI_STATUS,
      enRaiz: true,
      etiqueta: 'Mi Status',
      resumen: 'En qué etapa va una gestión, por su número.',
      icono: 'estado',
      componente: lazy(() => import('./MiStatus')),
    },
  ],
}
