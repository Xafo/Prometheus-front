import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TablaCoberturas } from './PasoCotizacion'
import type { Cobertura } from './tipos'

const cob = (certificado: number, descripcion: string, prima: number): Cobertura =>
  ({ certificado, codigo: descripcion, descripcion, moneda: 'L', sumaAsegurada: 1000, tasa: 0, prima, porcDeducible: '0', porcCoa: '', deducible: 0, deducibleMinimo: 0, deducibleMaximo: 0 } as unknown as Cobertura)

describe('Coberturas por certificado (QA)', () => {
  it('con un certificado es una sola tabla, sin pestañas', () => {
    render(<TablaCoberturas coberturas={[cob(1, 'ROBO TOTAL', 10), cob(1, 'CRISTALES', 5)]} moneda="L" />)
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })
  it('con varios, una pestaña por certificado y solo sus coberturas', async () => {
    render(<TablaCoberturas coberturas={[cob(2, 'GASTOS MEDICOS', 36), cob(3, 'ROBO TOTAL', 566), cob(3, 'CRISTALES', 229), cob(1, 'FUNERAL', 450)]} moneda="L" />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map(t => t.textContent)).toEqual(['Certificado 1', 'Certificado 2', 'Certificado 3'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('FUNERAL')).toBeInTheDocument()
    expect(screen.queryByText('ROBO TOTAL')).not.toBeInTheDocument()

    await userEvent.click(tabs[2])
    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getByText('ROBO TOTAL')).toBeInTheDocument()
    expect(within(panel).queryByText('FUNERAL')).not.toBeInTheDocument()
    expect(within(panel).getByText('Prima del certificado 3')).toBeInTheDocument()
    expect(within(panel).getByText('L 795.00')).toBeInTheDocument()
  })
})
