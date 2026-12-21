import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import {
  quotationCode,
  quotationsDb,
  requestQuotationSummaries,
  requestStatus,
  todayInCordoba,
  type QuotationRow,
} from '@/features/quotations/api/quotations.db'
import { presentFile } from '@/features/files/api/files.db'
import type { QuotationRequest, RequestHistoryEntry, RequestQuotationSummary } from '../types/request'
import { findRequestRow, personName, type RequestRow } from './requests.db'

/**
 * MSW handlers de solicitudes de cotización, según el contrato vigente
 * (§3.11, Sprint 4): `GET /quotation-requests/{id}`, el detalle de la
 * solicitud (CU-67), que también usa la cotización (CU-14). El alta, el
 * listado, los encargados de cotización y la subida de la documentación están
 * en `quotation-requests.mocks.ts`.
 */

/** Días corridos que tienen que pasar desde el último vencimiento para el aviso (D-100). */
const EXPIRED_OFFERS_DAYS = 5

/** `mrios` (ERP): registra las órdenes de compra de la semilla, que adjudican las cotizaciones. */
const PURCHASE_ORDER_USER = 2

/** Una fecha `AAAA-MM-DD` a esa hora de Córdoba (UTC−3), en ISO 8601; un ISO completo queda igual. */
function atCordoba(value: string, time: string): string {
  return value.length === 10 ? new Date(`${value}T${time}:00.000-03:00`).toISOString() : value
}

/** `date` + `days` días corridos, `AAAA-MM-DD`. */
function addDays(date: string, days: number): string {
  const current = new Date(`${date.slice(0, 10)}T12:00:00.000Z`)
  current.setUTCDate(current.getUTCDate() + days)
  return current.toISOString().slice(0, 10)
}

/** Días corridos de `from` a `to` (`AAAA-MM-DD`). */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00.000Z`) - Date.parse(`${from}T12:00:00.000Z`)) / 86_400_000)
}

/**
 * "Ofertas vencidas" (§3.11, D-100): en `IN_QUOTATION`, con todas sus
 * cotizaciones vencidas y la fecha del día (la de Córdoba) más de 5 días
 * corridos después del vencimiento más reciente.
 */
export function hasExpiredOffersWarning(requestId: number): boolean {
  if (requestStatus(requestId) !== 'IN_QUOTATION') return false
  const quotations: RequestQuotationSummary[] = requestQuotationSummaries(requestId)
  if (quotations.length === 0 || quotations.some((q) => q.status !== 'EXPIRED')) return false
  const lastExpiry = quotations
    .map((q) => q.expiresAt)
    .filter((date): date is string => date !== null)
    .sort()
    .at(-1)
  return lastExpiry !== undefined && daysBetween(lastExpiry, todayInCordoba()) > EXPIRED_OFFERS_DAYS
}

/**
 * El historial de la solicitud (§4, "Historial de estados", y §3.11): no se
 * guarda, se reconstruye con lo que tiene la semilla. El alta en `PENDING`; por
 * cada cotización, su creación, emisión, vencimiento (actor `SYSTEM`) y
 * adjudicación; el paso de la solicitud a `IN_QUOTATION` con la primera
 * cotización y a `CONCLUDED` con la última adjudicación, y la desestimación con
 * su motivo. Del más antiguo al más reciente.
 */
function historyOf(row: RequestRow): RequestHistoryEntry[] {
  const entries: RequestHistoryEntry[] = []
  const add = (
    at: string,
    code: string | null,
    from: string | null,
    to: string,
    userId: number | null,
    reason: string | null = null,
  ) =>
    entries.push({
      at,
      quotationCode: code,
      from,
      to,
      actor: userId === null ? 'SYSTEM' : 'USER',
      user: userId === null ? null : personName(userId),
      reason,
    })

  add(row.createdAt, null, null, 'PENDING', row.createdByUserId)

  const quotations: QuotationRow[] = quotationsDb.quotations
    .filter((q) => q.requestId === row.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  let lastAward: { at: string; userId: number } | null = null

  for (const [index, q] of quotations.entries()) {
    const code = quotationCode(q)
    if (index === 0) add(q.createdAt, null, 'PENDING', 'IN_QUOTATION', q.responsibleUserId)
    add(q.createdAt, code, null, 'DRAFT', q.responsibleUserId)
    if (q.quotedAt) add(atCordoba(q.quotedAt, '12:20'), code, 'DRAFT', 'QUOTED', q.responsibleUserId)
    if (q.status === 'EXPIRED' && q.expiresAt) {
      add(atCordoba(addDays(q.expiresAt, 1), '00:05'), code, 'QUOTED', 'EXPIRED', null)
    }
    if ((q.status === 'AWARDED' || q.status === 'PARTIALLY_AWARDED') && q.quotedAt) {
      const at = atCordoba(q.purchaseOrder?.date ?? addDays(q.quotedAt, 2), '10:30')
      add(at, code, 'QUOTED', q.status, PURCHASE_ORDER_USER)
      if (!lastAward || at > lastAward.at) lastAward = { at, userId: PURCHASE_ORDER_USER }
    }
  }

  if (requestStatus(row.id) === 'CONCLUDED' && lastAward) {
    add(lastAward.at, null, 'IN_QUOTATION', 'CONCLUDED', lastAward.userId)
  }
  if (row.dismissal) {
    add(
      row.dismissal.at,
      null,
      quotations.length > 0 ? 'IN_QUOTATION' : 'PENDING',
      'DISMISSED',
      row.dismissal.byUserId,
      row.dismissal.reason,
    )
  }

  // Estable: a igual hora queda el orden en que se agregaron.
  return entries.sort((a, b) => a.at.localeCompare(b.at))
}

/** La solicitud como la devuelve la API (§3.11): estado, cotizaciones, archivos e historial calculados. */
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
      ? { at: row.dismissal.at, reason: row.dismissal.reason, by: personName(row.dismissal.byUserId) }
      : null,
    expiredOffersWarning: hasExpiredOffersWarning(row.id),
    history: historyOf(row),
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
