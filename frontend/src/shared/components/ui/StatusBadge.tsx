import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

/** Los tonos de un estado (prototipo, `status-badge--*`). */
export type StatusTone = 'ambar' | 'azul' | 'verde' | 'neutral' | 'peligro'

interface StatusBadgeProps {
  children: ReactNode
  tone: StatusTone
}

/**
 * El estado de un registro en un listado, con un color por tono: pendiente
 * (ámbar), en curso (azul), cumplido (verde), cerrado (gris) o alerta (rojo).
 * Para una categoría, o el estado en el encabezado de un detalle, va `Badge`.
 */
export function StatusBadge({ children, tone }: StatusBadgeProps) {
  return <span className={cn('status-badge', `status-badge--${tone}`)}>{children}</span>
}
