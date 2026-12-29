import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { WORK_ORDER_STATUSES, type WorkOrderStatus } from '@/domain/workOrders'
import { apiError, validationError } from '@/shared/mocks/errors'
import { paginate, readPageOrError, readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { containsText } from '@/shared/mocks/text'
import type { WorkOrder, WorkOrderSummaryCounts } from '../types/work-order'
import { countsAsDelayed, findWorkOrderRef, listWorkOrders, runDailyControl, toWorkOrderDetail } from './work-orders.db'

/**
 * MSW handlers de las órdenes de trabajo (contrato vigente, §3.17, CU-19):
 * solo lectura, para el Jefe de Taller y el Encargado de Recepción (D-114).
 *
 * El contrato no da los `message` de estos errores: son propios del mock y la
 * pantalla no los interpreta (decide por `code`).
 */

const MESSAGES = {
  invalid: 'Los datos enviados no son válidos.', // (mock)
  invalidId: 'El identificador de la orden de trabajo no es válido.', // (mock)
  notFound: 'No se encontró la orden de trabajo.', // (mock)
}

/** Sin `status`, la lista no trae las facturadas ni las canceladas (escenario 1). */
const HIDDEN_BY_DEFAULT: WorkOrderStatus[] = ['INVOICED', 'CANCELLED']

const isStatus = (value: string): value is WorkOrderStatus => (WORK_ORDER_STATUSES as readonly string[]).includes(value)

/** Los indicadores, sobre todas las OT y sin los filtros (escenario 9). */
function summaryOf(all: WorkOrder[]): WorkOrderSummaryCounts {
  const count = (status: WorkOrderStatus) => all.filter((wo) => wo.status === status).length
  return {
    pendingMaterialPurchase: count('PENDING_MATERIAL_PURCHASE'),
    pendingConstruction: count('PENDING_CONSTRUCTION'),
    inConstruction: count('IN_CONSTRUCTION'),
    delayed: all.filter(countsAsDelayed).length,
  }
}

/** Por alta de la orden y, a igual alta, por número (`id` es el correlativo del número). */
function byCreation(a: WorkOrder, b: WorkOrder): number {
  return a.createdAt.localeCompare(b.createdAt) || a.id - b.id
}

export const workOrderHandlers = [
  http.get('/api/work-orders', ({ request }) => {
    const caller = authorize(request, MODULE_ROLES.workOrders)
    if (caller instanceof Response) return caller
    const pageParams = readPageOrError(request)
    if (pageParams instanceof Response) return pageParams

    const params = new URL(request.url).searchParams
    const status = params.get('status')
    const delayed = params.get('delayed')
    const search = params.get('search')?.trim() ?? ''
    const order = params.get('order') ?? 'desc'
    const errors = [
      ...(status !== null && !isStatus(status) ? [{ field: 'status', message: MESSAGES.invalid }] : []),
      ...(delayed !== null && delayed !== 'true' && delayed !== 'false' ? [{ field: 'delayed', message: MESSAGES.invalid }] : []),
      ...(search.length > 120 ? [{ field: 'search', message: MESSAGES.invalid }] : []),
      ...(order !== 'desc' && order !== 'asc' ? [{ field: 'order', message: MESSAGES.invalid }] : []),
    ]
    if (errors.length > 0) return validationError(request, errors)

    const all = listWorkOrders()
    const matching = all
      .filter((wo) => (status ? wo.status === status : !HIDDEN_BY_DEFAULT.includes(wo.status)))
      // D-125: `true`, las demoradas en un estado abierto; `false`, las demás.
      .filter((wo) => delayed === null || countsAsDelayed(wo) === (delayed === 'true'))
      // Contiene el texto, sin mayúsculas ni acentos (escenario 4).
      .filter((wo) => !search || containsText(wo.description, search))
      .sort((a, b) => (order === 'asc' ? byCreation(a, b) : byCreation(b, a)))

    return HttpResponse.json({ ...paginate(matching, pageParams), summary: summaryOf(all) })
  }),

  http.get('/api/work-orders/:workOrderId', ({ request, params }) => {
    const caller = authorize(request, MODULE_ROLES.workOrders)
    if (caller instanceof Response) return caller
    const id = readPathId(request, params.workOrderId, 'workOrderId', MESSAGES.invalidId)
    if (id instanceof Response) return id

    runDailyControl()
    const ref = findWorkOrderRef(id)
    if (!ref) return apiError(request, 404, MESSAGES.notFound, { code: 'WORK_ORDER_NOT_FOUND' })
    return HttpResponse.json(toWorkOrderDetail(ref))
  }),
]
