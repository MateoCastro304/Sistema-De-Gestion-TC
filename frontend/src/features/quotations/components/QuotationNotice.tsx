import { canAccess } from '@/domain/roles'
import { useSession } from '@/app/providers/SessionContext'
import type { QuotationStatus } from '../types/quotation'
import { quotationNotice } from '../utils/notice'

interface QuotationNoticeProps {
  status: QuotationStatus
  expiresAt: string | null
}

/**
 * Aviso de estado arriba del detalle de solo lectura (CU-15): qué pasa con
 * un borrador, un vencido o un adjudicado. Una cotización Cotizada no lleva.
 */
export function QuotationNotice({ status, expiresAt }: QuotationNoticeProps) {
  const roles = useSession().user?.roles ?? []
  const text = quotationNotice(status, canAccess(roles, 'quoting'), expiresAt)
  if (!text) return null

  return (
    <div className="form-notice" role="status">
      <p>{text}</p>
    </div>
  )
}
