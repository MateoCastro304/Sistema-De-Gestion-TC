import type { QuotationRequest } from '../types/request'
import { requestNotice } from '../utils/requestDetail'

interface RequestNoticeProps {
  request: QuotationRequest
  /** Quien cotiza ve además el aviso de ofertas vencidas. */
  canQuote: boolean
}

/** Por qué la solicitud está cerrada o qué espera: desestimada, concretada u ofertas vencidas. */
export function RequestNotice({ request, canQuote }: RequestNoticeProps) {
  const notice = requestNotice(request, canQuote)
  if (!notice) return null
  return (
    <p className="field-alert" role="status">
      {notice}
    </p>
  )
}
