import type { ReactNode } from 'react'
import { TrashButton } from '@/shared/components/ui'

interface ItemRowProps {
  /** "Proceso propio 1": nombra al botón de quitar. */
  title: string
  /** "Por unidad: $ 1.273,50" o "Costo de lote: $ 15.000,00". */
  subtotal: string
  onRemove: () => void
  children: ReactNode
}

/** Una fila de componente del ítem: sus campos, el subtotal y "Quitar". */
export function ItemRow({ title, subtotal, onRemove, children }: ItemRowProps) {
  return (
    <div className="item-row">
      <div className="item-row__fields">{children}</div>
      <span className="item-row__subtotal">{subtotal}</span>
      <TrashButton label={`Quitar ${title}`} onClick={onRemove} />
    </div>
  )
}

interface ItemListStepProps {
  title: string
  intro: string
  count: number
  children: ReactNode
  /** Los botones de abajo: "+ Agregar …" y el alta rápida. */
  actions: ReactNode
}

/** Un paso de componentes opcionales en filas (procesos, tercerizados, repuestos). */
export function ItemListStep({ title, intro, count, children, actions }: ItemListStepProps) {
  return (
    <>
      <div className="item-section-title">
        <h3>{title}</h3>
        <span className="item-section-title__text">{intro}</span>
      </div>
      {children}
      {count === 0 && <span className="item-muted">Ninguno cargado. Es opcional.</span>}
      <div className="item-list-actions">{actions}</div>
    </>
  )
}
