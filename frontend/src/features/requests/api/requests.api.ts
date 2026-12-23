import { ApiError } from '@/shared/api/ApiError'
import { http } from '@/shared/api/http'
import type { BlockingQuotation, DismissalResult, QuotationRequest } from '../types/request'

const QUOTATION_REQUESTS = '/quotation-requests'

/** Una solicitud con su documentación y sus cotizaciones (§3.11). */
export async function getQuotationRequest(id: number): Promise<QuotationRequest> {
  const { data } = await http.get<QuotationRequest>(`${QUOTATION_REQUESTS}/${id}`)
  return data
}

/** Cuerpo de un 409 de la desestimación: `blockingQuotations` solo viene con `QUOTATION_REQUEST_NOT_DISMISSABLE`. */
interface DismissalConflictBody {
  code?: string
  message?: string
  blockingQuotations?: BlockingQuotation[]
}

/**
 * Desestima una solicitud con su motivo (CU-62). Responde `200` con la
 * solicitud ya en `DISMISSED`.
 *
 * El 409 se acepta como respuesta (`validateStatus`) para leer
 * `blockingQuotations`, que `ApiError` no conserva. Si el 409 es otro
 * (`QUOTATION_REQUEST_CLOSED`), se lanza como `ApiError`, igual que lo haría el
 * interceptor.
 */
export async function dismissQuotationRequest(id: number, reason: string): Promise<DismissalResult> {
  const response = await http.post<QuotationRequest | DismissalConflictBody>(
    `${QUOTATION_REQUESTS}/${id}/dismissal`,
    { reason },
    { validateStatus: (status) => (status >= 200 && status < 300) || status === 409 },
  )
  if (response.status !== 409) return { dismissed: true, request: response.data as QuotationRequest }

  const body = response.data as DismissalConflictBody
  const message = body.message ?? 'No se pudo desestimar la solicitud.'
  if (body.code === 'QUOTATION_REQUEST_NOT_DISMISSABLE') {
    return { dismissed: false, message, blockingQuotations: body.blockingQuotations ?? [] }
  }
  throw new ApiError(409, message, { code: body.code })
}
