import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface OptionCardProps {
  selected: boolean
  onClick: () => void
  children: ReactNode
  /** Borde punteado: "Es una variante nueva", "Registrar como revisión nueva". */
  dashed?: boolean
}

/**
 * Una opción que se marca con un clic (un archivo, una pieza encontrada, la
 * variante): la casilla con ✓ a la izquierda y el texto al lado, como `box()`
 * y `opt()` del prototipo.
 */
export function OptionCard({ selected, onClick, children, dashed = false }: OptionCardProps) {
  return (
    <button
      type="button"
      className={cn('option-card', selected && 'option-card--selected', dashed && 'option-card--dashed')}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className="option-card__box" aria-hidden="true">
        {selected ? '✓' : ''}
      </span>
      {children}
    </button>
  )
}
