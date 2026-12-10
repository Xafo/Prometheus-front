import { Campo, Selector } from '../../compartido/ui'
import type { CampoFormulario, Valores } from './tipos'

const formatoMiles = new Intl.NumberFormat('es-HN', { maximumFractionDigits: 2 })
/** Separador de miles solo en cifras grandes: un rango de años se lee «1980», no «1,980» (igual que la API). */
const formatoNumero = { format: (n: number) => (Math.abs(n) >= 10_000 ? formatoMiles.format(n) : String(n)) }

/** Valida un campo igual que el servidor (ValidadorValores): obligatorio, número y rango. */
export function validarCampo(c: CampoFormulario, valor: string | undefined): string {
  const v = (valor ?? '').trim()
  if (!v) return c.requerido ? `Completa «${c.etiqueta}».` : ''
  if (c.tipoDato === 'NUMERO') {
    const n = Number(v)
    if (!Number.isFinite(n)) return `«${c.etiqueta}» debe ser un número.`
    if (c.valorMinimo != null && n < c.valorMinimo) return `Debe ser mayor o igual a ${formatoNumero.format(c.valorMinimo)}.`
    if (c.valorMaximo != null && n > c.valorMaximo) return `Debe ser menor o igual a ${formatoNumero.format(c.valorMaximo)}.`
  }
  return ''
}

export function validarTodo(campos: CampoFormulario[], valores: Valores): Record<string, string> {
  const errores: Record<string, string> = {}
  for (const c of campos) {
    const e = validarCampo(c, valores[c.codigo])
    if (e) errores[c.codigo] = e
  }
  return errores
}

type Props = {
  campos: CampoFormulario[]
  valores: Valores
  errores: Record<string, string>
  alCambiar: (codigo: string, valor: string) => void
  alSalir?: (codigo: string) => void
}

/** Formulario armado con la configuración del plan (Mantenimiento Cotizador Público). */
export function FormularioDinamico({ campos, valores, errores, alCambiar, alSalir }: Props) {
  return (
    <div className="rejilla-cp">
      {campos.map(c => {
        const comun = { 'data-campo': c.codigo, error: errores[c.codigo] || undefined }
        const etiqueta = c.requerido ? c.etiqueta : `${c.etiqueta} (opcional)`
        if (c.tipoDato === 'LISTA')
          return <Selector key={c.codigo} {...comun} etiqueta={etiqueta} valor={valores[c.codigo] ?? ''} required={c.requerido}
            opciones={(c.opciones ?? []).map(o => ({ codigo: o.codigo, descripcion: o.etiqueta }))}
            alCambiar={v => alCambiar(c.codigo, v)} onBlur={() => alSalir?.(c.codigo)} />
        if (c.tipoDato === 'BOOLEANO')
          return <Selector key={c.codigo} {...comun} etiqueta={etiqueta} valor={valores[c.codigo] ?? ''} required={c.requerido}
            opciones={[{ codigo: 'true', descripcion: 'Sí' }, { codigo: 'false', descripcion: 'No' }]}
            alCambiar={v => alCambiar(c.codigo, v)} onBlur={() => alSalir?.(c.codigo)} />
        const rango = c.tipoDato !== 'NUMERO' ? undefined
          : c.valorMinimo != null && c.valorMaximo != null ? `Entre ${formatoNumero.format(c.valorMinimo)} y ${formatoNumero.format(c.valorMaximo)}`
            : c.valorMinimo != null ? `Mínimo ${formatoNumero.format(c.valorMinimo)}`
              : c.valorMaximo != null ? `Máximo ${formatoNumero.format(c.valorMaximo)}` : undefined
        return (
          <Campo key={c.codigo} {...comun} etiqueta={etiqueta} required={c.requerido} ayuda={rango}
            type={c.tipoDato === 'FECHA' ? 'date' : 'text'} inputMode={c.tipoDato === 'NUMERO' ? 'decimal' : undefined}
            value={valores[c.codigo] ?? ''} maxLength={300}
            onChange={e => alCambiar(c.codigo, c.tipoDato === 'NUMERO' ? e.target.value.replace(/[^\d.]/g, '') : e.target.value)}
            onBlur={() => alSalir?.(c.codigo)} />
        )
      })}
    </div>
  )
}
