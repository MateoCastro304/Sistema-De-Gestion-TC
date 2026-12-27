import { formatMoney } from '@/shared/lib/money'
import type { BadgeVariant } from '@/shared/components/ui'
import type { QuotationRequestStatus } from '@/features/requests'
import type { Currency, Part, QuotationItem, QuotationStatus } from '../types/quotation'

/**
 * Textos de la cotización, como los muestra el prototipo: monedas, estados,
 * importes y fechas.
 */

export const CURRENCY_LABEL: Record<Currency, string> = {
  ARS: 'Pesos (ARS)',
  USD: 'Dólares (USD)',
}

export const CURRENCY_OPTIONS = (['ARS', 'USD'] as const).map((value) => ({ value, label: CURRENCY_LABEL[value] }))

/** Rótulo y color del chip de estado (prototipo, `EST_COT`). */
export const QUOTATION_STATUS: Record<QuotationStatus, { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: 'Borrador', variant: 'ambar' },
  QUOTED: { label: 'Cotizado', variant: 'azul' },
  EXPIRED: { label: 'Vencido', variant: 'neutral' },
  AWARDED: { label: 'Adjudicado', variant: 'verde' },
  PARTIALLY_AWARDED: { label: 'Adjudicado parcial', variant: 'verde' },
}

export const REQUEST_STATUS_LABEL: Record<QuotationRequestStatus, string> = {
  PENDING: 'Pendiente',
  IN_QUOTATION: 'En cotización',
  CONCLUDED: 'Concretada',
  DISMISSED: 'Desestimada',
}

/** Un importe en la moneda de la cotización: "$ 117.282,00" o "US$ 13,20". */
export function formatAmount(currency: Currency, value: number): string {
  return `${currency === 'USD' ? 'US$' : '$'} ${formatMoney(value)}`
}

/** "Nombre Apellido"; sin apellido (`null`, el encargado del cliente), solo el nombre. */
export function fullName(person: { firstName: string; lastName: string | null }): string {
  return `${person.firstName} ${person.lastName ?? ''}`.trim()
}

/** "2026-11-19" → "19/11/2026". */
export function formatDate(date: string): string {
  const [year, month, day] = date.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** "2026-12-01" → "martes 01/12/2026". */
export function formatWeekdayDate(date: string): string {
  const weekday = WEEKDAYS[new Date(`${date.slice(0, 10)}T12:00:00.000Z`).getUTCDay()]
  return `${weekday} ${formatDate(date)}`
}

/** "2026-11-11T13:05:00.000Z" → "11/11/2026", en la hora de Córdoba. */
export function formatDateFromIso(iso: string): string {
  return formatDate(todayInCordoba(new Date(iso)))
}

/** La fecha en Córdoba (`AAAA-MM-DD`): la de emisión, si se emitiera ahora. */
export function todayInCordoba(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Cordoba' }).format(now)
}

/** "1 ítem", "3 ítems". */
export function itemCountLabel(count: number): string {
  return count === 1 ? '1 ítem' : `${count} ítems`
}

/** "30 %", "2,5 %" (prototipo, `fmtPct`). */
export function formatPercentage(value: number): string {
  return `${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })} %`
}

/** "P-450 rev. B", "P-450 rev. B · variante", o el código interno si no tiene plano (prototipo, `pzLabel`). */
export function partLabel(part: Part): string {
  const { drawingNumber, revision, variant, internalCode } = part
  if (!drawingNumber) return internalCode ?? ''
  return `${drawingNumber}${revision ? ` rev. ${revision}` : ''}${variant ? ' · variante' : ''}`
}

/** La pieza de un ítem, como `partLabel`. */
export function partReference(item: QuotationItem): string {
  return partLabel(item.part)
}
