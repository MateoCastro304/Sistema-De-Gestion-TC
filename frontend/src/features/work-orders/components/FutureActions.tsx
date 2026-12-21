import { useToast } from '@/app/providers/ToastContext'
import type { WorkOrderStatus } from '@/domain/workOrders'
import { Badge, Button } from '@/shared/components/ui'

interface FutureAction {
  label: string
  useCase: string
}

/**
 * Lo que se hará con la OT en cada estado, en los casos de uso de los sprints
 * que siguen (prototipo, `FUT`). Se muestran como "A futuro" y solo avisan.
 */
const FUTURE_ACTIONS: Partial<Record<WorkOrderStatus, FutureAction[]>> = {
  PENDING_MATERIAL_PURCHASE: [{ label: 'Registrar compra de material', useCase: 'CU-25' }],
  MATERIAL_ORDERED: [{ label: 'Registrar recepción de material', useCase: 'CU-26' }],
  PENDING_CONSTRUCTION: [{ label: 'Registrar inicio de construcción', useCase: 'CU-27' }],
  IN_CONSTRUCTION: [
    { label: 'Modificar hoja de ruta', useCase: 'CU-28' },
    { label: 'Registrar finalización', useCase: 'CU-30' },
  ],
  FINISHED: [{ label: 'Registrar entrega', useCase: 'CU-31' }],
  DELIVERED: [{ label: 'Registrar facturación', useCase: 'CU-32' }],
}

/** Las acciones del encabezado del detalle según el estado de la OT. */
export function FutureActions({ status }: { status: WorkOrderStatus }) {
  const showToast = useToast()
  const actions = FUTURE_ACTIONS[status] ?? []
  if (actions.length === 0) return null

  return (
    <div className="detail-header__actions">
      {actions.map(({ label, useCase }) => (
        <Button key={useCase} variant="secondary" title="El sistema todavía no lo soporta" onClick={() => showToast('info', `${label} (${useCase}) es del próximo sprint.`)}>
          {label}
          <Badge variant="ambar">
            A futuro
          </Badge>
        </Button>
      ))}
    </div>
  )
}
