import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { requestQuotationSummaries, requestStatus } from '@/features/quotations/api/quotations.db'
import { presentFile } from '@/features/files/api/files.db'
import type { QuotationRequest } from '../types/request'
import { findRequestRow, personName, type RequestRow } from './requests.db'

/**
 * MSW handlers de solicitudes de cotización, según el contrato del Sprint 3
 * (§3.11): `GET /quotation-requests/{id}`, que usa la cotización (CU-14,
 * escenarios 2 y 3). El alta, el listado, los encargados de cotización y la
 * subida de la documentación (HU-13) están en `quotation-requests.mocks.ts`.
 */

/** La solicitud como la devuelve la API (§3.11): estado, cotizaciones y archivos calculados. */
export function toQuotationRequest(row: RequestRow): QuotationRequest {
  return {
    id: row.id,
    number: row.id,
    code: `COT-${row.id}`,
    status: requestStatus(row.id),
    requestDate: row.requestDate,
    customerReference: row.customerReference,
    description: row.description,
    manager: row.manager,
    factory: row.factory,
    assignee: personName(row.assigneeUserId),
    documents: row.documents.map(presentFile),
    quotations: requestQuotationSummaries(row.id),
    dismissal: row.dismissal
      ? { date: row.dismissal.date, reason: row.dismissal.reason, by: personName(row.dismissal.byUserId) }
      : null,
    createdAt: row.createdAt,
  }
}

export const requestHandlers = [
  http.get('/api/quotation-requests/:requestId', ({ request, params }) => {
    const caller = authorize(request, MODULE_ROLES.quotationRequests)
    if (caller instanceof Response) return caller
    const id = readPathId(request, params.requestId, 'requestId', 'El identificador de la solicitud no es válido.')
    if (id instanceof Response) return id

    const row = findRequestRow(id)
    if (!row) {
      return apiError(request, 404, 'No se encontró la solicitud de cotización.', { code: 'QUOTATION_REQUEST_NOT_FOUND' })
    }

    return HttpResponse.json(toQuotationRequest(row))
  }),
]
