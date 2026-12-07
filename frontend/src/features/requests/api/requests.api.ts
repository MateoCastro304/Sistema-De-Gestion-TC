import { http } from '@/shared/api/http'
import type { QuotationRequest } from '../types/request'

const QUOTATION_REQUESTS = '/quotation-requests'

/** Una solicitud con su documentación y sus cotizaciones (§3.11). */
export async function getQuotationRequest(id: number): Promise<QuotationRequest> {
  const { data } = await http.get<QuotationRequest>(`${QUOTATION_REQUESTS}/${id}`)
  return data
}
