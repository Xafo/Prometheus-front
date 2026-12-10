import type { LazyExoticComponent, ComponentType } from 'react'
import type { NombreIcono } from '../compartido/ui/Icono'

/**
 * Una pantalla del portal.
 * - Migrada del legado: `urlLegado` es la URL exacta de MENU_PERFIL.TXT_URL (clave de permiso y de menú en Oracle).
 * - Propia del portal (sin `urlLegado`, p. ej. el Cotizador Público): aparece en el grupo `grupo` y, si trae `permiso`,
 *   solo para quien lo tenga en /api/sesion (D-23).
 */
export type PantallaModulo = {
  urlLegado?: string
  /** Solo pantallas propias: permiso de /api/sesion que la habilita. */
  permiso?: string
  /** Solo pantallas propias: título del grupo del menú donde aparece. */
  grupo?: string
  /** Solo pantallas propias: opción suelta al inicio del menú, fuera de los grupos (p. ej. «Mi Status»). */
  enRaiz?: boolean
  /** Título de la tarjeta en el inicio, si el del menú no se entiende fuera de su grupo (p. ej. «Cotizar»). */
  etiquetaInicio?: string
  /** Una línea bajo el título de la tarjeta en el inicio. */
  resumen?: string
  ruta: string
  componente: LazyExoticComponent<ComponentType>
  /** Nombre claro para el menú; si falta, se usa el de Oracle en tipo oración. */
  etiqueta?: string
  icono?: NombreIcono
  /** Acción destacada arriba del menú (p. ej. «Nueva cotización»). */
  accionPrincipal?: string
}

export type ManifiestoModulo = {
  perfil: 'INTERMEDIARIO' | 'PORTAL'
  nombre: string
  pantallas: PantallaModulo[]
}
