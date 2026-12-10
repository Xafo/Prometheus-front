import type { ReactNode } from 'react'

export function Alerta({ tipo = 'info', children }: { tipo?: 'error' | 'exito' | 'advertencia' | 'info'; children: ReactNode }) {
  return <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>{children}</div>
}
