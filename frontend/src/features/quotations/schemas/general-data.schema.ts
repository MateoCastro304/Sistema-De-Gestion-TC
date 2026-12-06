import { z } from 'zod'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import type { Quotation, QuotationCreate, QuotationUpdate } from '../types/quotation'

/**
 * Datos generales de una cotización (CU-14, pasos 3 a 6 y A4). Los montos y
 * el plazo son texto porque el usuario los escribe con formato argentino; se
 * pasan a número al armar el cuerpo. Mensajes del contrato (§3.12, `POST
 * /quotations`); los del tope del plazo y de las observaciones no están en el
 * contrato (decisión 3 del desarrollador).
 */

/** Valor propuesto por el frontend, no por la API (D-61). */
export const PROPOSED_VALIDITY_DAYS = 7
export const MAX_VALIDITY_DAYS = 365
export const MAX_NOTES_LENGTH = 1000

export const MESSAGES = {
  currency: 'Elegí la moneda de la cotización',
  exchangeRateMissing: 'Ingresá el valor del dólar',
  exchangeRateInvalid: 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)',
  validityDaysMissing: 'Ingresá el plazo de validez',
  validityDaysInvalid: 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0',
  validityDaysTooLong: `El plazo de validez puede ser de hasta ${MAX_VALIDITY_DAYS} días hábiles`,
  notesTooLong: `Las observaciones admiten hasta ${MAX_NOTES_LENGTH} caracteres`,
}

const exchangeRate = z.string().superRefine((value, ctx) => {
  const parsed = parseMoney(value)
  if (parsed.ok) return
  ctx.addIssue({
    code: 'custom',
    message: parsed.problem === 'missing' ? MESSAGES.exchangeRateMissing : MESSAGES.exchangeRateInvalid,
  })
})

const validityDays = z.string().superRefine((value, ctx) => {
  const text = value.trim()
  if (text === '') ctx.addIssue({ code: 'custom', message: MESSAGES.validityDaysMissing })
  else if (!/^\d+$/.test(text) || Number(text) === 0) ctx.addIssue({ code: 'custom', message: MESSAGES.validityDaysInvalid })
  else if (Number(text) > MAX_VALIDITY_DAYS) ctx.addIssue({ code: 'custom', message: MESSAGES.validityDaysTooLong })
})

const notes = z.string().max(MAX_NOTES_LENGTH, MESSAGES.notesTooLong)

/** Modificar un borrador: la moneda no se edita. */
export const editGeneralDataSchema = z.object({ exchangeRate, validityDays, notes })

/** Crear: además, la moneda. */
export const generalDataSchema = editGeneralDataSchema.extend({
  currency: z.union([z.literal(''), z.enum(['ARS', 'USD'])]).refine((value) => value !== '', MESSAGES.currency),
})

/** Lo que tiene el formulario (la moneda arranca vacía) y lo que sale de validarlo. */
export type GeneralDataValues = z.input<typeof generalDataSchema>
export type GeneralDataOutput = z.output<typeof generalDataSchema>
export type EditGeneralDataValues = z.infer<typeof editGeneralDataSchema>

/** Un monto que el schema ya validó. */
function toAmount(value: string): number {
  const parsed = parseMoney(value)
  if (!parsed.ok) throw new Error(`Monto sin validar: "${value}"`)
  return parsed.value
}

const cleanNotes = (value: string) => value.trim() || null

/**
 * Formulario de una cotización nueva: el valor del dólar de la API (vacío si
 * no se pudo obtener) y el plazo propuesto.
 */
export function emptyGeneralData(rate?: number): GeneralDataValues {
  return {
    currency: '',
    exchangeRate: rate === undefined ? '' : formatMoney(rate),
    validityDays: String(PROPOSED_VALIDITY_DAYS),
    notes: '',
  }
}

export function toQuotationCreate(requestId: number, values: GeneralDataOutput): QuotationCreate {
  return {
    requestId,
    currency: values.currency,
    exchangeRate: toAmount(values.exchangeRate),
    validityDays: Number(values.validityDays.trim()),
    notes: cleanNotes(values.notes),
  }
}

export function toEditGeneralData(quotation: Quotation): EditGeneralDataValues {
  return {
    exchangeRate: formatMoney(quotation.exchangeRate),
    validityDays: String(quotation.validityDays),
    notes: quotation.notes ?? '',
  }
}

/**
 * Solo lo que cambió. Vacío si no cambió nada: la pantalla no llama a la API
 * (decisión 4 del desarrollador).
 */
export function toQuotationUpdate(quotation: Quotation, values: EditGeneralDataValues): QuotationUpdate {
  const update: QuotationUpdate = {}
  const rate = toAmount(values.exchangeRate)
  const days = Number(values.validityDays.trim())
  const newNotes = cleanNotes(values.notes)
  if (rate !== quotation.exchangeRate) update.exchangeRate = rate
  if (days !== quotation.validityDays) update.validityDays = days
  if (newNotes !== quotation.notes) update.notes = newNotes
  return update
}
