import { http, HttpResponse } from 'msw'
import { MODULE_ROLES } from '@/domain/roles'
import { apiError, validationError, type FieldError } from '@/shared/mocks/errors'
import { readPathId } from '@/shared/mocks/paging'
import { authorize, type Caller } from '@/shared/mocks/session'
import { findRequestRow } from '@/features/requests/api/requests.db'
import type { QuotationCreate, QuotationUpdate } from '../types/quotation'
import {
  addBusinessDays,
  findQuotationRow,
  quotationCode,
  quotationsDb,
  requestStatus,
  todayInCordoba,
  toQuotation,
  type QuotationRow,
} from './quotations.db'

/**
 * MSW handlers de cotizaciones (CU-14 Registrar), según el contrato del
 * Sprint 3 (§3.12): crear, ver, modificar los datos generales, eliminar un
 * borrador y emitirlo. El listado (`GET /quotations`) y los responsables son
 * de HU-15.
 *
 * Lectura: `ERP` o `EC`. Escritura: `EC`, sobre cualquier borrador, sea o no
 * su responsable (D-73).
 */

const READ_ROLES = MODULE_ROLES.quotations
const WRITE_ROLES = MODULE_ROLES.quoting

/** El desglose de costos de los ítems solo viaja para el `EC` (D-65). */
const seesBreakdown = (caller: Caller) => WRITE_ROLES.some((role) => caller.roles.includes(role))

// Mensajes del contrato (§3.12, `POST /quotations`). Los marcados "(mock)" no
// están en el contrato (decisión 3 del desarrollador, HU-14).
const MESSAGES = {
  currencyMissing: 'Elegí la moneda de la cotización',
  currencyInvalid: 'La moneda tiene que ser ARS o USD', // (mock)
  currencyLocked: 'La moneda no se puede modificar',
  exchangeRateMissing: 'Ingresá el valor del dólar',
  exchangeRateInvalid: 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)',
  validityDaysMissing: 'Ingresá el plazo de validez',
  validityDaysInvalid: 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0',
  validityDaysTooLong: 'El plazo de validez puede ser de hasta 365 días hábiles', // (mock)
  notesTooLong: 'Las observaciones admiten hasta 1000 caracteres', // (mock)
  requestNotFound: 'No existe una solicitud con ese identificador.',
}

const MAX_VALIDITY_DAYS = 365
const MAX_NOTES = 1000

const isMissing = (value: unknown) => value === undefined || value === null || value === ''

/** Mayor a 0 y con hasta dos decimales. */
const isValidRate = (value: unknown) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0 &&
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-9

/** Valida los datos generales. Al modificar, solo lo que vino. */
function validateGeneralData(body: QuotationUpdate & { currency?: unknown }, creating: boolean): FieldError[] {
  const errors: FieldError[] = []

  if (creating) {
    if (isMissing(body.currency)) errors.push({ field: 'currency', message: MESSAGES.currencyMissing })
    else if (body.currency !== 'ARS' && body.currency !== 'USD') {
      errors.push({ field: 'currency', message: MESSAGES.currencyInvalid })
    }
  } else if (body.currency !== undefined) {
    errors.push({ field: 'currency', message: MESSAGES.currencyLocked })
  }

  if (creating || body.exchangeRate !== undefined) {
    if (isMissing(body.exchangeRate)) errors.push({ field: 'exchangeRate', message: MESSAGES.exchangeRateMissing })
    else if (!isValidRate(body.exchangeRate)) errors.push({ field: 'exchangeRate', message: MESSAGES.exchangeRateInvalid })
  }

  if (creating || body.validityDays !== undefined) {
    const days = body.validityDays
    if (isMissing(days)) errors.push({ field: 'validityDays', message: MESSAGES.validityDaysMissing })
    else if (typeof days !== 'number' || !Number.isInteger(days) || days <= 0) {
      errors.push({ field: 'validityDays', message: MESSAGES.validityDaysInvalid })
    } else if (days > MAX_VALIDITY_DAYS) {
      errors.push({ field: 'validityDays', message: MESSAGES.validityDaysTooLong })
    }
  }

  if (typeof body.notes === 'string' && body.notes.trim().length > MAX_NOTES) {
    errors.push({ field: 'notes', message: MESSAGES.notesTooLong })
  }
  return errors
}

const cleanNotes = (notes: string | null | undefined) => notes?.trim() || null

function readId(request: Request, raw: unknown) {
  return readPathId(request, raw, 'quotationId', 'El identificador de la cotización no es válido.')
}

function notFound(request: Request) {
  return apiError(request, 404, 'No se encontró la cotización solicitada.', { code: 'QUOTATION_NOT_FOUND' })
}

function notDraft(request: Request, message: string) {
  return apiError(request, 409, message, { code: 'QUOTATION_NOT_DRAFT' })
}

/** Sesión, rol e id de la ruta; después, que la cotización exista. */
function findForWrite(request: Request, rawId: unknown): QuotationRow | Response {
  const caller = authorize(request, WRITE_ROLES)
  if (caller instanceof Response) return caller
  const id = readId(request, rawId)
  if (id instanceof Response) return id
  return findQuotationRow(id) ?? notFound(request)
}

export const quotationHandlers = [
  http.post('/api/quotations', async ({ request }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller

    const body = (await request.json()) as QuotationCreate
    const errors = validateGeneralData(body, true)
    const requestRow = typeof body.requestId === 'number' ? findRequestRow(body.requestId) : undefined
    if (!requestRow) errors.push({ field: 'requestId', message: MESSAGES.requestNotFound })
    if (errors.length > 0 || !requestRow) return validationError(request, errors)

    const status = requestStatus(requestRow.id)
    if (status === 'CONCLUDED' || status === 'DISMISSED') {
      return apiError(request, 409, 'La solicitud está cerrada: no admite nuevas cotizaciones.', {
        code: 'QUOTATION_REQUEST_CLOSED',
      })
    }

    // El número de orden sigue al último asignado, aunque se haya eliminado (escenario 8).
    requestRow.lastSequence += 1
    const row: QuotationRow = {
      id: quotationsDb.nextId++,
      requestId: requestRow.id,
      sequence: requestRow.lastSequence,
      status: 'DRAFT',
      responsibleUserId: caller.userId,
      currency: body.currency,
      exchangeRate: body.exchangeRate,
      validityDays: body.validityDays,
      notes: cleanNotes(body.notes),
      createdAt: new Date().toISOString(),
      quotedAt: null,
      expiresAt: null,
      items: [],
      commercialConditions: null,
    }
    quotationsDb.quotations.push(row)
    return HttpResponse.json(toQuotation(row, true), { status: 201 })
  }),

  http.get('/api/quotations/:quotationId', ({ request, params }) => {
    const caller = authorize(request, READ_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id
    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    return HttpResponse.json(toQuotation(row, seesBreakdown(caller)))
  }),

  // Datos generales de un borrador: no van a ningún historial (RN32) y no
  // recalculan los ítems (RN28).
  http.patch('/api/quotations/:quotationId', async ({ request, params }) => {
    const caller = authorize(request, WRITE_ROLES)
    if (caller instanceof Response) return caller
    const id = readId(request, params.quotationId)
    if (id instanceof Response) return id

    const body = (await request.json()) as QuotationUpdate & { currency?: unknown }
    if (Object.values(body).every((value) => value === undefined)) {
      return validationError(request, [], 'Enviá al menos un campo para modificar.')
    }
    const errors = validateGeneralData(body, false)
    if (errors.length > 0) return validationError(request, errors)

    const row = findQuotationRow(id)
    if (!row) return notFound(request)
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se modifica un borrador.')

    if (body.exchangeRate !== undefined) row.exchangeRate = body.exchangeRate
    if (body.validityDays !== undefined) row.validityDays = body.validityDays
    if (body.notes !== undefined) row.notes = cleanNotes(body.notes)
    return HttpResponse.json(toQuotation(row, true))
  }),

  // El número del borrador eliminado no se reutiliza: `lastSequence` de la
  // solicitud no cambia. Si era la única cotización, la solicitud vuelve a
  // Pendiente (su estado se calcula).
  http.delete('/api/quotations/:quotationId', ({ request, params }) => {
    const row = findForWrite(request, params.quotationId)
    if (row instanceof Response) return row
    if (row.status !== 'DRAFT') return notDraft(request, 'La cotización ya fue emitida: solo se eliminan borradores.')

    quotationsDb.quotations = quotationsDb.quotations.filter((q) => q.id !== row.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post('/api/quotations/:quotationId/issue', ({ request, params }) => {
    const row = findForWrite(request, params.quotationId)
    if (row instanceof Response) return row
    if (row.status !== 'DRAFT') return notDraft(request, `La cotización ${quotationCode(row)} ya fue emitida.`)

    // Si faltan las dos cosas, responde el de ítems.
    if (row.items.length === 0) {
      return apiError(request, 422, 'La cotización no tiene ítems. Agregá al menos uno para poder emitirla.', {
        code: 'QUOTATION_WITHOUT_ITEMS',
      })
    }
    if (!row.commercialConditions?.paymentTerms.trim()) {
      return apiError(
        request,
        422,
        'Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.',
        { code: 'PAYMENT_TERMS_REQUIRED' },
      )
    }

    // Fecha de cotización: hoy en Córdoba. Vencimiento: + plazo en días hábiles (RN29).
    const today = todayInCordoba()
    row.status = 'QUOTED'
    row.quotedAt = today
    row.expiresAt = addBusinessDays(today, row.validityDays)
    return HttpResponse.json(toQuotation(row, true))
  }),
]
