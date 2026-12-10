import type { ReactNode } from 'react'

export function Insignia({ tono = 'neutra', children }: { tono?: 'neutra' | 'info' | 'exito' | 'advertencia' | 'error'; children: ReactNode }) {
  return <span className={`insignia insignia-${tono}`}>{children}</span>
}
