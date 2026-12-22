import type { BlockingQuotation, QuotationRequest, RequestQuotationSummary } from '../types/request'
import { todayInCordoba, formatDay } from './dates'
import { QUOTATION_STATUS, itemCountLabel } from './requestDetail'

/**
 * Qué pasa al desestimar una solicitud (CU-62), calculado con las
 * cotizaciones del detalle, como lo hace el prototipo (`modalDesestimar`)
 * antes de llamar a la API.
 */

/** Una línea de las listas del modal: "COT-120-1 · Vencido" y debajo "Se conserva sin cambios". */
export interface DismissalLine {
  id: number
  title: string
  detail: string
}

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** "jueves 26/11/2026". */
function weekdayDate(date: string): string {
  const day = date.slice(0, 10)
  return `${WEEKDAYS[new Date(`${day}T12:00:00.000Z`).getUTCDay()]} ${formatDay(day)}`
}

const isAwarded = (status: RequestQuotationSummary['status']) =>
  status === 'AWARDED' || status === 'PARTIALLY_AWARDED'

/** Cotizada con vencimiento igual o posterior a hoy en Córdoba (D-102). */
const isCurrent = (quotation: Pick<RequestQuotationSummary, 'status' | 'expiresAt'>, today: string) =>
  quotation.status === 'QUOTED' && quotation.expiresAt !== null && quotation.expiresAt.slice(0, 10) >= today

/** Vencida, o Cotizada cuyo vencimiento ya pasó aunque el control diario no la marcó (D-117). */
const isExpired = (quotation: RequestQuotationSummary, today: string) =>
  quotation.status === 'EXPIRED' ||
  (quotation.status === 'QUOTED' && quotation.expiresAt !== null && quotation.expiresAt.slice(0, 10) < today)

/** Las cotizaciones que impiden desestimar: primero las adjudicadas, después las vigentes. */
export function blockingQuotationsOf(request: QuotationRequest): BlockingQuotation[] {
  const today = todayInCordoba()
  const awarded = request.quotations.filter((q) => isAwarded(q.status))
  const current = request.quotations.filter((q) => isCurrent(q, today))
  return [...awarded, ...current].map(({ id, code, status, expiresAt }) => ({ id, code, status, expiresAt }))
}

/** El texto de "No se puede desestimar": con una adjudicada explica que hubo trabajo. */
export function blockedMessage(request: QuotationRequest, blocking: BlockingQuotation[]): string {
  if (blocking.some((q) => isAwarded(q.status))) {
    return (
      `La solicitud ${request.code} tiene cotizaciones adjudicadas: el cliente aprobó un trabajo, así que no terminó sin trabajo. ` +
      'Se cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final.'
    )
  }
  return `La solicitud ${request.code} tiene cotizaciones vigentes. Se podrá cerrar cuando venzan.`
}

/** "COT-120-1 · Cotizado" y "Vigente hasta el jueves 26/11/2026" (o la cantidad de ítems). */
export function blockingLines(request: QuotationRequest, blocking: BlockingQuotation[]): DismissalLine[] {
  return blocking.map((quotation) => {
    const itemCount = request.quotations.find((q) => q.id === quotation.id)?.itemCount
    const detail =
      quotation.status === 'QUOTED' && quotation.expiresAt
        ? `Vigente hasta el ${weekdayDate(quotation.expiresAt)}`
        : itemCount !== undefined
          ? itemCountLabel(itemCount)
          : ''
    return { id: quotation.id, title: `${quotation.code} · ${QUOTATION_STATUS[quotation.status].label}`, detail }
  })
}

/** Los borradores que se eliminan y las vencidas que se conservan. */
export function dismissalEffects(request: QuotationRequest) {
  const today = todayInCordoba()
  const drafts = request.quotations.filter((q) => q.status === 'DRAFT')
  const expired = request.quotations.filter((q) => isExpired(q, today))
  const lines: DismissalLine[] = [
    ...drafts.map((q) => ({ id: q.id, title: `${q.code} · Borrador`, detail: 'Se elimina con sus ítems' })),
    ...expired.map((q) => ({ id: q.id, title: `${q.code} · Vencido`, detail: 'Se conserva sin cambios' })),
  ]
  return { draftCodes: drafts.map((q) => q.code), lines }
}

/** "Se elimina el borrador COT-121-1 y las piezas…"; `null` si no tiene borradores. */
export function draftsNotice(draftCodes: string[]): string | null {
  if (draftCodes.length === 0) return null
  return draftCodes.length === 1
    ? `Se elimina el borrador ${draftCodes[0]} y las piezas que existen sólo por sus ítems.`
    : `Se eliminan los borradores ${draftCodes.join(', ')} y las piezas que existen sólo por sus ítems.`
}

/** "Solicitud COT-121 desestimada. Se eliminó el borrador COT-121-1." */
export function dismissedMessage(code: string, draftCodes: string[]): string {
  if (draftCodes.length === 0) return `Solicitud ${code} desestimada.`
  const drafts = draftCodes.length === 1 ? 'Se eliminó el borrador ' : 'Se eliminaron los borradores '
  return `Solicitud ${code} desestimada. ${drafts}${draftCodes.join(', ')}.`
}
