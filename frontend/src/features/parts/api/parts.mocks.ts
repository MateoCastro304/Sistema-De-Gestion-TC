import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { issuedAppearancesOf, issuedQuotationCount, quotationCode, quotedUnitPrice } from '@/features/quotations/api/quotations.db'
import type { PartHistoryGroup, PartHistoryQuotation } from '../types/part'
import { factoryCode, nextInternalCode, partsDb, samePlanText, toPart, type PartRow } from './parts.db'

/**
 * MSW handlers de las búsquedas de piezas del ítem de cotización (CU-14.1),
 * según el contrato vigente (§3.13): por número de plano y la lista de piezas
 * sin plano de una fábrica. Solo para el Encargado de Cotización.
 *
 * Van registrados antes que la guardia de `/api/factories*` del Sprint 1, que
 * es para el `ERP` (ver `app/mocks/handlers.ts`).
 */

const ROLES = MODULE_ROLES.quoting

const MAX_DRAWING = 60
const MAX_REVISION = 20

// Los mensajes de los parámetros no están en el contrato (mock).
const MESSAGES = {
  drawingMissing: 'Ingresá el número de plano',
  drawingBlank: 'Ingresá el número de plano o el código interno.',
  drawingTooLong: `El número de plano admite hasta ${MAX_DRAWING} caracteres`,
  revisionTooLong: `La revisión admite hasta ${MAX_REVISION} caracteres`,
}

/** La pieza como la devuelven las búsquedas: con `issuedQuotationCount`. */
const toSearchResult = (row: PartRow) => ({ ...toPart(row), issuedQuotationCount: issuedQuotationCount(row.id) })

/** Sesión, rol, id de la ruta y que la fábrica exista. */
function findFactory(request: Request, raw: unknown): string | Response {
  const caller = authorize(request, ROLES)
  if (caller instanceof Response) return caller
  const id = readPathId(request, raw, 'factoryId', 'El identificador de la fábrica no es válido.')
  if (id instanceof Response) return id
  const factoryId = String(id)
  if (!factoryCode(factoryId)) {
    return apiError(request, 404, 'No se encontró la fábrica solicitada.', { code: 'FACTORY_NOT_FOUND' })
  }
  return factoryId
}

/** Vacías primero; después en orden natural, sin distinguir mayúsculas ni acentos (el contrato no fija más). */
function compareOptional(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (!a) return -1
  if (!b) return 1
  return a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })
}

/** De la más reciente a la más antigua; con la misma fecha, la de solicitud y orden más altos (escenario 47). */
function compareQuotations(a: PartHistoryQuotation, b: PartHistoryQuotation): number {
  return (
    b.quotedAt.localeCompare(a.quotedAt) ||
    quotationOrder(b.quotationCode) - quotationOrder(a.quotationCode) ||
    a.itemPosition - b.itemPosition
  )
}

/** `COT-120-2` → 120.002: la solicitud y, después, el número de orden. */
function quotationOrder(code: string): number {
  const [, request, sequence] = code.split('-').map(Number)
  return request * 1000 + sequence
}

export const partHandlers = [
  http.get('/api/factories/:factoryId/parts/without-drawing', ({ request, params }) => {
    const factoryId = findFactory(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId

    const items = partsDb.parts
      .filter((p) => p.factoryId === factoryId && p.internalCode)
      .sort((a, b) => a.internalCode!.localeCompare(b.internalCode!, 'es', { numeric: true }))
      .map(toSearchResult)
    return HttpResponse.json({ items, nextInternalCode: nextInternalCode(factoryId) })
  }),

  // Historial de cotizaciones de un plano o código interno (CU-16, DTC-4): solo las emitidas.
  http.get('/api/factories/:factoryId/parts/history', ({ request, params }) => {
    const caller = authorize(request, ROLES)
    if (caller instanceof Response) return caller
    const id = readPathId(request, params.factoryId, 'factoryId', 'El identificador de la fábrica no es válido.')
    if (id instanceof Response) return id
    const factoryId = String(id)

    const query = new URL(request.url).searchParams
    const errors: FieldError[] = []
    for (const name of query.keys()) {
      if (name !== 'drawing') errors.push({ field: name, message: 'El parámetro no existe.' })
    }
    const drawing = query.get('drawing')
    if (errors.length === 0) {
      // Sin el parámetro, o con solo espacios o guiones (escenarios 33 y 51).
      if (drawing === null || samePlanText(drawing, '')) errors.push({ field: 'drawing', message: MESSAGES.drawingBlank })
      else if (drawing.length > MAX_DRAWING) errors.push({ field: 'drawing', message: MESSAGES.drawingTooLong })
    }
    if (errors.length > 0) return validationError(request, errors, 'Los parámetros de consulta no son válidos.')

    if (!factoryCode(factoryId)) {
      return apiError(request, 404, 'No se encontró la fábrica solicitada.', { code: 'FACTORY_NOT_FOUND' })
    }

    // El plano completo, o el código interno de una pieza sin plano (escenarios 9 y 11).
    const pieces = partsDb.parts.filter(
      (p) => p.factoryId === factoryId && samePlanText(p.drawingNumber ?? p.internalCode, drawing),
    )
    const items: PartHistoryGroup[] = pieces
      .sort((a, b) => compareOptional(a.revision, b.revision) || compareOptional(a.variant, b.variant))
      .map((row) => ({
        part: toPart(row),
        quotations: issuedAppearancesOf(row.id)
          .map(({ quotation, item, position, isComponent, quantity }): PartHistoryQuotation => ({
            quotationId: quotation.id,
            quotationCode: quotationCode(quotation),
            quotationStatus: quotation.status as PartHistoryQuotation['quotationStatus'],
            quotedAt: quotation.quotedAt ?? '',
            currency: quotation.currency,
            exchangeRate: quotation.exchangeRate,
            itemId: item.id,
            itemPosition: position,
            isComponent,
            quantity,
            unitPrice: isComponent ? null : quotedUnitPrice(quotation, item),
            awarded: item.awarded === true,
            costDeviation: null,
            notes: quotation.notes,
            workOrderId: item.workOrder?.id ?? null,
          }))
          .sort(compareQuotations),
      }))
    return HttpResponse.json({ items })
  }),

  http.get('/api/factories/:factoryId/parts', ({ request, params }) => {
    const factoryId = findFactory(request, params.factoryId)
    if (factoryId instanceof Response) return factoryId

    const query = new URL(request.url).searchParams
    const drawingNumber = query.get('drawingNumber')?.trim() ?? ''
    // Sin el parámetro, o vacío: la pieza sin revisión.
    const revision = query.get('revision')?.trim() || null
    const errors: FieldError[] = []
    if (!drawingNumber) errors.push({ field: 'drawingNumber', message: MESSAGES.drawingMissing })
    else if (drawingNumber.length > MAX_DRAWING) errors.push({ field: 'drawingNumber', message: MESSAGES.drawingTooLong })
    if (revision && revision.length > MAX_REVISION) errors.push({ field: 'revision', message: MESSAGES.revisionTooLong })
    if (errors.length > 0) return validationError(request, errors, 'Los parámetros de consulta no son válidos.')

    const samePlan = partsDb.parts.filter(
      (p) => p.factoryId === factoryId && p.drawingNumber !== null && samePlanText(p.drawingNumber, drawingNumber),
    )
    return HttpResponse.json({
      exactMatches: samePlan.filter((p) => samePlanText(p.revision, revision)).map(toSearchResult),
      otherVersions: samePlan.filter((p) => !samePlanText(p.revision, revision)).map(toSearchResult),
    })
  }),
]
