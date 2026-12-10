import type { TipoDocumento } from './api'

export function normalizarDocumento(tipo: TipoDocumento, texto: string) {
  const documento = texto.replace(/[\s-]/g, '').toUpperCase()
  const patron = { identidad: /^\d{13}$/, rtn: /^\d{14}$/, extranjero: /^[A-Z0-9]{5,20}$/ }
  return patron[tipo].test(documento) ? documento : null
}

export function fechaHonduras(dias = 0, ahora = new Date()) {
  return new Date(ahora.getTime() + (dias * 24 - 6) * 3600000).toISOString().slice(0, 10)
}
