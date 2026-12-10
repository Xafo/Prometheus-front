import type { NombreIcono } from '../../../../compartido/ui/Icono'

export type PresentacionArea = { icono: NombreIcono; detalle: string }

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

/**
 * Ícono y una línea de ayuda para cada área, según su nombre (el código cambia entre ambientes; el nombre no).
 * Autos → auto; Diversos/Daños → edificio; Personas → gastos médicos. Cualquier otra → escudo.
 */
export function presentacionArea(descripcion: string): PresentacionArea {
  const d = sinTildes(descripcion)
  if (/AUTO|VEHIC/.test(d)) return { icono: 'auto', detalle: 'Vehículos particulares y comerciales' }
  if (/PERSON|VIDA|MEDIC|SALUD|ACCIDENT/.test(d)) return { icono: 'salud', detalle: 'Gastos médicos, vida y accidentes' }
  if (/DIVERS|DANO|INCEND|PROPIED|HOGAR|EDIFIC|PATRIMON/.test(d)) return { icono: 'edificio', detalle: 'Propiedades, negocios y bienes' }
  return { icono: 'escudo', detalle: 'Ver los planes disponibles' }
}

/** «AUTOS» → «Autos». Lo que ya viene con mayúsculas y minúsculas se respeta. */
export function nombreArea(descripcion: string): string {
  const s = descripcion.trim()
  if (s !== s.toUpperCase()) return s
  const m = s.toLocaleLowerCase('es')
  return m.charAt(0).toLocaleUpperCase('es') + m.slice(1)
}
