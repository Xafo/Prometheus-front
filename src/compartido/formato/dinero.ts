const formato = new Intl.NumberFormat('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** L 12,345.67 / US$ 1,234.00 */
export function dinero(monto: number, moneda: 'L' | 'US' = 'L'): string {
  return `${moneda === 'US' ? 'US$' : 'L'} ${formato.format(monto)}`
}
