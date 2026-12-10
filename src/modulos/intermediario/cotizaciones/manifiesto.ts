import { lazy } from 'react'
import type { ManifiestoModulo } from '../../tipos'

export const manifiestoCotizaciones: ManifiestoModulo = {
  perfil: 'INTERMEDIARIO',
  nombre: 'Cotizaciones',
  pantallas: [
    {
      urlLegado: 'CotizadorDinamico/Bandeja.aspx',
      ruta: '/intermediario/cotizaciones/bandeja',
      etiqueta: 'Bandeja de cotizaciones',
      resumen: 'Tus cotizaciones: búscalas, descárgalas o retómalas.',
      icono: 'bandeja',
      componente: lazy(() => import('./bandeja/Bandeja')),
    },
    {
      urlLegado: 'CotizadorDinamico/CotizadorDinamico.aspx',
      ruta: '/intermediario/cotizaciones/cotizador',
      etiqueta: 'Cotizador',
      resumen: 'Cotiza un producto y guarda la cotización.',
      icono: 'cotizar',
      accionPrincipal: 'Nueva cotización',
      componente: lazy(() => import('./cotizador/Cotizador')),
    },
  ],
}
