import { ValueOrDash } from '@/shared/components/ui'
import type { Currency } from '../types/quotation'
import type { ItemCosts } from '../utils/itemCosts'
import { formatAmount } from '../utils/format'

interface ItemCostCardProps {
  costs: ItemCosts
  currency: Currency
  /** En la edición, si cambió la cantidad: los costos de lote no se recalculan solos. */
  quantityChanged: boolean
}

/** "Costo del ítem": el resumen al costado, de "Material" a "Repuestos" (prototipo, `res`). */
export function ItemCostCard({ costs, currency, quantityChanged }: ItemCostCardProps) {
  const money = (value: number) => formatAmount(currency, value)
  const quantity = costs.quantity ? (costs.quantity === 1 ? '1 unidad' : `${costs.quantity} unidades`) : null

  return (
    <aside className="item-cost-card" aria-label="Costo del ítem">
      <div className="item-section-title">
        <h3>Costo del ítem</h3>
      </div>
      <dl className="item-cost-card__list">
        <div className="item-cost-card__row">
          <dt>Costos de lote</dt>
          <dd>{money(costs.batchCost)}</dd>
        </div>
        <div className="item-cost-card__row">
          <dt>Costo por unidad</dt>
          <dd>{money(costs.unitCost)}</dd>
        </div>
        <div className="item-cost-card__row">
          <dt>Cantidad</dt>
          <dd>
            <ValueOrDash value={quantity} />
          </dd>
        </div>
        <div className="item-cost-card__row item-cost-card__row--total">
          <dt>Costo total</dt>
          <dd>{money(costs.totalCost)}</dd>
        </div>
        <div className="item-cost-card__row item-cost-card__row--total">
          <dt>Precio unitario</dt>
          <dd>{money(costs.unitPrice)}</dd>
        </div>
      </dl>
      {quantityChanged && (
        <span className="item-cost-card__warning">Cambió la cantidad: revisá material, tercerizados e insumo de pintura.</span>
      )}
      <span className="item-cost-card__note">Costo total = lote + cantidad × por unidad.</span>
    </aside>
  )
}
