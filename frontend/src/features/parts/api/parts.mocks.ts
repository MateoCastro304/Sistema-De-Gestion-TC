import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize } from '@/shared/mocks/session'
import { issuedQuotationCount } from '@/features/quotations/api/quotations.db'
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
