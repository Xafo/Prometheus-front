import type { OpcionMenu } from '../compartido/api/auth'
import type { NombreIcono } from '../compartido/ui/Icono'
import type { ManifiestoModulo, PantallaModulo } from './tipos'

export type NodoMenu = {
  id: number
  descripcion: string
  icono: string | null
  /** Ruta del portal nuevo; null en grupos. */
  ruta: string | null
  hijos: NodoMenu[]
  /** Ícono del portal (del manifiesto; los grupos usan «carpeta»). */
  simbolo: NombreIcono
  /** Texto del botón destacado, si la pantalla lo declara. */
  accionPrincipal?: string
  /** Título y resumen para la tarjeta del inicio. */
  etiquetaInicio?: string
  resumen?: string
}

/** Ícono de cada grupo del menú (los grupos vienen de Oracle sin ícono del portal). */
export function iconoGrupo(titulo: string): NombreIcono {
  const t = titulo.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (t.includes('publico')) return 'calculadora'
  if (t.startsWith('cotiza')) return 'cotizar'
  if (t.startsWith('emisi') || t.startsWith('emisor')) return 'escudo'
  return 'carpeta'
}

const hoja = (id: number, descripcion: string, icono: string | null, p: PantallaModulo): NodoMenu => ({
  id, descripcion, icono, ruta: p.ruta, hijos: [], simbolo: p.icono ?? 'carpeta', accionPrincipal: p.accionPrincipal,
  etiquetaInicio: p.etiquetaInicio, resumen: p.resumen,
})

/** «COTIZADOR DINAMICO» → «Cotizador dinamico». Lo que ya viene con mayúsculas y minúsculas se respeta. */
export function tipoOracion(t: string): string {
  const s = t.trim()
  if (s !== s.toUpperCase()) return s
  const minus = s.toLocaleLowerCase('es')
  return minus.charAt(0).toLocaleUpperCase('es') + minus.slice(1)
}

/**
 * Arma el menú del portal: solo hojas cuya URL legada está migrada (tiene manifiesto);
 * los grupos que quedan vacíos se ocultan (decisión D-01: lo no migrado no se muestra).
 */
export function construirMenu(opciones: OpcionMenu[], manifiestos: ManifiestoModulo[], permisos: readonly string[] = []): NodoMenu[] {
  const pantallaPorUrl = new Map<string, PantallaModulo>()
  for (const m of manifiestos) for (const p of m.pantallas) if (p.urlLegado) pantallaPorUrl.set(p.urlLegado.toLowerCase(), p)

  const hijosDe = (padre: number): NodoMenu[] =>
    opciones
      .filter(o => o.padre === padre)
      .map<NodoMenu | null>(o => {
        const hijos = hijosDe(o.id)
        const p = o.url ? pantallaPorUrl.get(o.url.toLowerCase()) : undefined
        if (o.url) return p ? hoja(o.id, p.etiqueta ?? tipoOracion(o.descripcion), o.icono, p) : null
        const titulo = tipoOracion(o.descripcion)
        return hijos.length > 0 ? { id: o.id, descripcion: titulo, icono: o.icono, ruta: null, hijos, simbolo: iconoGrupo(titulo) } : null
      })
      .filter((n): n is NodoMenu => n !== null)

  const propios = gruposPropios(manifiestos, permisos)
  return [...propios.raiz, ...hijosDe(0), ...propios.grupos]
}

/** ¿La sesión puede abrir esta pantalla? Migradas: si Oracle la envió en el menú. Propias: si tiene el permiso. */
export function pantallaPermitida(p: PantallaModulo, opciones: OpcionMenu[], permisos: readonly string[]): boolean {
  if (p.urlLegado) return opciones.some(o => o.url?.toLowerCase() === p.urlLegado!.toLowerCase())
  return !p.permiso || permisos.includes(p.permiso)
}

/**
 * Pantallas propias del portal (sin opción en el menú de Oracle). Las `enRaiz` van sueltas al inicio del menú;
 * el resto, en grupos al final. Ids negativos para no chocar con los de Oracle.
 */
function gruposPropios(manifiestos: ManifiestoModulo[], permisos: readonly string[]): { raiz: NodoMenu[]; grupos: NodoMenu[] } {
  const grupos = new Map<string, NodoMenu[]>()
  const raiz: NodoMenu[] = []
  let id = -1
  for (const m of manifiestos) for (const p of m.pantallas) {
    if (p.urlLegado || !pantallaPermitida(p, [], permisos)) continue
    const titulo = p.grupo ?? m.nombre
    if (p.enRaiz) { raiz.push(hoja(id--, p.etiqueta ?? titulo, null, p)); continue }
    grupos.set(titulo, [...(grupos.get(titulo) ?? []), hoja(id--, p.etiqueta ?? titulo, null, p)])
  }
  return { raiz, grupos: [...grupos].map(([titulo, hijos]) => ({ id: id--, descripcion: titulo, icono: null, ruta: null, hijos, simbolo: iconoGrupo(titulo) })) }
}

/** ¿El grupo contiene la ruta actual? (para abrirlo solo). */
export function contieneRuta(n: NodoMenu, ruta: string): boolean {
  return n.ruta === ruta || n.hijos.some(h => contieneRuta(h, ruta))
}

/** Hojas del menú en orden (para accesos directos y la acción principal). */
export function hojas(menu: NodoMenu[]): NodoMenu[] {
  return menu.flatMap(n => (n.ruta ? [n] : hojas(n.hijos)))
}

/** Primera pantalla disponible (para redirigir tras el login o cuando una ruta no existe). */
export function primeraRuta(menu: NodoMenu[]): string | null {
  for (const n of menu) {
    if (n.ruta) return n.ruta
    const r = primeraRuta(n.hijos)
    if (r) return r
  }
  return null
}
