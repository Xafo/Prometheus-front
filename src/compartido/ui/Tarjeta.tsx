import type { HTMLAttributes } from 'react'

export function Tarjeta({ className = '', ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`tarjeta ${className}`.trim()} {...resto} />
}
