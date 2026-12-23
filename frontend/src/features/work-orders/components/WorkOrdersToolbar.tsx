import { WORK_ORDER_STATUSES, WORK_ORDER_STATUS_LABEL, type WorkOrderStatus } from '@/domain/workOrders'
import { SearchField, Select, type SelectOption } from '@/shared/components/ui'

/**
 * El filtro "Estado": `''` es "En curso" (sin `status`: todas menos las
 * facturadas y las canceladas), `DELAYED` es "Demoradas" (`delayed=true`) y
 * el resto, un estado (contrato §3.17, "Cómo lo usa el prototipo").
 */
export type WorkOrderFilter = '' | 'DELAYED' | WorkOrderStatus

export type WorkOrderOrder = 'desc' | 'asc'

const FILTER_OPTIONS: SelectOption<WorkOrderFilter>[] = [
  { value: '', label: 'En curso' },
  { value: 'DELAYED', label: 'Demoradas' },
  ...WORK_ORDER_STATUSES.map((status) => ({ value: status, label: WORK_ORDER_STATUS_LABEL[status] })),
]

const ORDER_OPTIONS: SelectOption<WorkOrderOrder>[] = [
  { value: 'desc', label: 'Más recientes primero' },
  { value: 'asc', label: 'Más antiguas primero' },
]

interface WorkOrdersToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  filter: WorkOrderFilter
  onFilterChange: (filter: WorkOrderFilter) => void
  order: WorkOrderOrder
  onOrderChange: (order: WorkOrderOrder) => void
}

/** Buscador por descripción, filtro de estado y orden, con los textos del prototipo. */
export function WorkOrdersToolbar({
  search,
  onSearchChange,
  filter,
  onFilterChange,
  order,
  onOrderChange,
}: WorkOrdersToolbarProps) {
  return (
    <div className="toolbar">
      <SearchField
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar por descripción del trabajo"
        label="Buscar órdenes de trabajo"
      />
      <Select
        aria-label="Filtrar por estado"
        value={filter}
        onChange={onFilterChange}
        options={FILTER_OPTIONS}
      />
      <Select aria-label="Orden" value={order} onChange={onOrderChange} options={ORDER_OPTIONS} />
    </div>
  )
}
