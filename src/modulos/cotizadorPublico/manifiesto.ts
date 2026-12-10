import { lazy } from 'react'
import type { ManifiestoModulo } from '../tipos'
import { PERMISO_ADMINISTRAR, RUTA_MANTENIMIENTO, RUTA_PORTAL } from './rutas'

/** Pantallas propias del portal (no están en el menú de Oracle): se muestran según /api/sesion (D-23). */
export const manifiestoCotizadorPublico: ManifiestoModulo = {
  perfil: 'PORTAL',
  nombre: 'Cotizador público',
  pantallas: [
    {
      ruta: RUTA_PORTAL,
      grupo: 'Cotizador público',
      etiqueta: 'Cotizar',
      etiquetaInicio: 'Cotizador público',
      resumen: 'Cifra referencial rápida, sin guardar la cotización.',
      icono: 'calculadora',
      componente: lazy(() => import('./PaginaPortal')),
    },
    {
      ruta: RUTA_MANTENIMIENTO,
      grupo: 'Cotizador público',
      etiqueta: 'Mantenimiento',
      etiquetaInicio: 'Mantenimiento del cotizador público',
      resumen: 'Planes, campos y tarifas del cotizador público.',
      icono: 'ajustes',
      // Solo administradores (CotizadorPublico:Administradores); la API también responde 403 al resto.
      permiso: PERMISO_ADMINISTRAR,
      componente: lazy(() => import('./mantenimiento/Mantenimiento')),
    },
  ],
}
