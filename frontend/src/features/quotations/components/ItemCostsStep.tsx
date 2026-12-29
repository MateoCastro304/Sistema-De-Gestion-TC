import { ValueOrDash } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import type { Currency } from '../types/quotation'
import type { ItemCosts } from '../utils/itemCosts'
import { formatAmount } from '../utils/format'

interface ItemCostsStepProps {
  costs: ItemCosts
  currency: Currency
  hasPainting: boolean
  /** Qué componentes tiene el ítem: un grupo sin componentes se ve apagado. */
  counts: { ownProcesses: number; outsourcedProcesses: number; spareParts: number }
}

const units = (quantity: number) => (quantity === 1 ? '1 unidad' : `${quantity} unidades`)

/**
 * "Resumen de costos" (CU-14.1, paso 12): los cinco grupos con su tipo de
 * costo, los componentes si los hay (CU-14.2), el costo total y el precio
 * unitario (`desglose` del prototipo).
 */
export function ItemCostsStep({ costs, currency, hasPainting, counts }: ItemCostsStepProps) {
  const money = (value: number) => formatAmount(currency, value)
  const groups = [
    { title: 'Material', kind: 'costo de lote', total: money(costs.material), empty: costs.material === 0 },
    {
      title: 'Procesos propios',
      kind: 'costo por unidad',
      total: `${money(costs.ownProcessesTotal)} por unidad`,
      empty: counts.ownProcesses === 0,
    },
    { title: 'Tercerizados', kind: 'costo de lote', total: money(costs.outsourcedTotal), empty: counts.outsourcedProcesses === 0 },
    {
      title: 'Pintura',
      kind: 'insumo de lote y pintado por unidad',
      total: hasPainting ? `${money(costs.paintingSupply)} de lote + ${money(costs.paintingLabor)} por unidad` : money(0),
      empty: !hasPainting,
    },
    {
      title: 'Repuestos',
      kind: 'costo por unidad',
      total: `${money(costs.sparePartsTotal)} por unidad`,
      empty: counts.spareParts === 0,
    },
    ...(costs.components.length > 0
      ? [
          {
            title: 'Componentes',
            kind: 'cantidad efectiva × costo de cada componente',
            total: money(costs.componentsCost),
            empty: false,
          },
        ]
      : []),
  ]

  return (
    <>
      <div className="item-section-title">
        <h3>Resumen de costos</h3>
        <span className="item-section-title__text">
          Para <ValueOrDash value={costs.quantity ? units(costs.quantity) : null} />. Los precios todavía no incluyen las
          condiciones comerciales.
        </span>
      </div>
      <ul className="item-cost-groups">
        {groups.map((group) => (
          <li key={group.title} className={cn('item-cost-groups__row', group.empty && 'item-cost-groups__row--empty')}>
            <span className="item-cost-groups__text">
              <span className="item-cost-groups__title">{group.title}</span>
              <span className="item-cost-groups__kind">{group.kind}</span>
            </span>
            <span className="item-cost-groups__total">{group.total}</span>
          </li>
        ))}
      </ul>
      <div className="item-cost-totals">
        <div className="item-cost-totals__box">
          <span className="item-cost-totals__label">Costo total</span>
          <span className="item-cost-totals__value">{money(costs.totalCost)}</span>
          <span className="item-cost-totals__formula">
            {`lote ${money(costs.batchCost)} + ${costs.quantity} × ${money(costs.unitCost)} por unidad` +
              (costs.components.length > 0 ? ` + componentes ${money(costs.componentsCost)}` : '')}
          </span>
        </div>
        <div className="item-cost-totals__box">
          <span className="item-cost-totals__label">Precio unitario</span>
          <span className="item-cost-totals__value">{money(costs.unitPrice)}</span>
          <span className="item-cost-totals__formula">{`costo total ÷ ${costs.quantity}`}</span>
        </div>
      </div>
    </>
  )
}
