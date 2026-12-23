import { Badge } from '@/shared/components/ui'
import type { BadgeVariant } from '@/shared/components/ui'
import { REQUEST_STATUS_LABEL, type QuotationRequestStatus } from '../types/quotation-request'

/** Los colores del estado del prototipo (`EST_SOL`). */
const STATUS_VARIANT: Record<QuotationRequestStatus, BadgeVariant> = {
  PENDING: 'ambar',
  IN_QUOTATION: 'azul',
  CONCLUDED: 'verde',
  DISMISSED: 'neutral',
}

/** El estado de una solicitud, en el listado y en su detalle. */
export function RequestStatusBadge({ status }: { status: QuotationRequestStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{REQUEST_STATUS_LABEL[status]}</Badge>
}
