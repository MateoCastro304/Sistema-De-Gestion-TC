import { Badge, StatusBadge } from '@/shared/components/ui'
import type { StatusTone } from '@/shared/components/ui'
import { REQUEST_STATUS_LABEL, type QuotationRequestStatus } from '../types/quotation-request'

/** Los colores del estado del prototipo (`EST_SOL`). */
const STATUS_TONE: Record<QuotationRequestStatus, StatusTone> = {
  PENDING: 'ambar',
  IN_QUOTATION: 'azul',
  CONCLUDED: 'verde',
  DISMISSED: 'neutral',
}

interface RequestStatusBadgeProps {
  status: QuotationRequestStatus
  /** Con el color de cada estado, como en el listado; el encabezado del detalle lleva la etiqueta común. */
  colored?: boolean
}

/** El estado de una solicitud, en el listado y en su detalle. */
export function RequestStatusBadge({ status, colored = false }: RequestStatusBadgeProps) {
  const label = REQUEST_STATUS_LABEL[status]
  if (colored) return <StatusBadge tone={STATUS_TONE[status]}>{label}</StatusBadge>
  return <Badge variant={STATUS_TONE[status]}>{label}</Badge>
}
