import { cn } from '@/shared/lib/cn'
import type { WorkOrderSummaryCounts } from '../types/work-order'
import type { WorkOrderFilter } from './WorkOrdersToolbar'

interface WorkOrderIndicatorsProps {
  summary: WorkOrderSummaryCounts
  /** El filtro de estado elegido: marca el indicador que le corresponde. */
  filter: WorkOrderFilter
  /** Tocar un indicador filtra por su grupo; tocarlo de nuevo vuelve a "En curso". */
  onFilterChange: (filter: WorkOrderFilter) => void
}

/**
 * Los indicadores del taller (escenario 9), sobre todas las OT y sin los
 * filtros de la consulta. Son botones: cada uno filtra la lista por su grupo,
 * como en el prototipo.
 */
export function WorkOrderIndicators({ summary, filter, onFilterChange }: WorkOrderIndicatorsProps) {
  const indicators: { filter: WorkOrderFilter; label: string; count: number; alert?: boolean }[] = [
    { filter: 'PENDING_MATERIAL_PURCHASE', label: 'Por comprar material', count: summary.pendingMaterialPurchase },
    { filter: 'PENDING_CONSTRUCTION', label: 'Por construir', count: summary.pendingConstruction },
    { filter: 'IN_CONSTRUCTION', label: 'En construcción', count: summary.inConstruction },
    { filter: 'DELAYED', label: 'Demorados', count: summary.delayed, alert: true },
  ]

  return (
    <div className="stat-cards" role="group" aria-label="Indicadores del taller">
      {indicators.map((indicator) => {
        const on = filter === indicator.filter
        return (
          <button
            key={indicator.filter}
            type="button"
            className={cn('stat-card', on && 'stat-card--on', indicator.alert && indicator.count > 0 && 'stat-card--alerta')}
            aria-pressed={on}
            onClick={() => onFilterChange(on ? '' : indicator.filter)}
          >
            <span className="stat-card__value">{indicator.count}</span>
            <span className="stat-card__label">{indicator.label}</span>
          </button>
        )
      })}
    </div>
  )
}
