import { lazy } from 'react'
import type { ManifiestoModulo } from '../../tipos'

export const manifiestoEmisor: ManifiestoModulo = {
  perfil: 'INTERMEDIARIO',
  nombre: 'Emisión',
  pantallas: [{
    urlLegado: 'EmisoAutos/BuscarCliente.aspx',
    ruta: '/intermediario/emisor',
    etiqueta: 'Emisor',
    resumen: 'Registra al cliente y emite una póliza.',
    icono: 'cotizar',
    componente: lazy(() => import('./Emisor')),
  }],
}
