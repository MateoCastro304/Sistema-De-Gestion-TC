import type { BadgeVariant } from '@/shared/components/ui'
import { formatDateTime } from '@/shared/lib/dates'
import { formatArs, formatUsd } from '@/shared/lib/money'
import type { QuotationRequest, RequestHistoryEntry, RequestQuotationSummary } from '../types/request'
import { REQUEST_STATUS_LABEL, type QuotationRequestStatus } from '../types/quotation-request'
import { formatDay, todayInCordoba } from './dates'

/** Textos del detalle de la solicitud (CU-67), como los muestra el prototipo. */

/**
 * Rótulo y color del estado de una cotización (contrato §2, `QuotationStatus`).
 * La cotización tiene los suyos, pero ya depende de esta feature: importarlos
 * de allá armaría un ciclo.
 */
export const QUOTATION_STATUS: Record<RequestQuotationSummary['status'], { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: 'Borrador', variant: 'ambar' },
  QUOTED: { label: 'Cotizado', variant: 'azul' },
  EXPIRED: { label: 'Vencido', variant: 'neutral' },
  AWARDED: { label: 'Adjudicado', variant: 'verde' },
  PARTIALLY_AWARDED: { label: 'Adjudicado parcial', variant: 'verde' },
}

/** "Nombre Apellido"; sin apellido (`null`), solo el nombre. */
export function personFullName(person: { firstName: string; lastName: string | null }): string {
  return `${person.firstName} ${person.lastName ?? ''}`.trim()
}

const TITLE_DESCRIPTION_LENGTH = 60

/** El título del detalle: "EDASA · Eje de transmisión para la línea de…". */
export function requestTitle({ factory, description }: QuotationRequest): string {
  // Se corta en el último espacio para no partir una palabra.
  const short =
    description.length <= TITLE_DESCRIPTION_LENGTH
      ? description
      : `${description.slice(0, TITLE_DESCRIPTION_LENGTH).replace(/\s+\S*$/, '')}…`
  return `${factory.legalName} · ${short}`
}

/** "COT-123 · Pedido 4512 · 19/11/2026 · asignada a Federico Paz". */
export function requestSubtitle(request: QuotationRequest): string {
  return [
    request.code,
    ...(request.customerReference ? [`Pedido ${request.customerReference}`] : []),
    formatDay(request.requestDate),
    `asignada a ${personFullName(request.assignee)}`,
  ].join(' · ')
}

/** Una solicitud Pendiente o En cotización admite cotizaciones; las otras dos están cerradas. */
export function isOpen(status: QuotationRequestStatus): boolean {
  return status === 'PENDING' || status === 'IN_QUOTATION'
}

/** "1 ítem", "3 ítems". */
export function itemCountLabel(count: number): string {
  return count === 1 ? '1 ítem' : `${count} ítems`
}

/** "$ 218.262,00", "US$ 13,20" o "sin precio" si no tiene ítems. */
export function finalPriceLabel({ currency, finalPrice }: RequestQuotationSummary): string {
  if (finalPrice === null) return 'sin precio'
  return currency === 'USD' ? formatUsd(finalPrice) : formatArs(finalPrice)
}

/** Los planos, fotos y modelos: el total del prototipo no cuenta el PDF de la solicitud. */
export function attachmentsTotalLabel(request: QuotationRequest): string {
  const total = request.documents.filter((document) => document.type !== 'REQUEST_PDF').length
  if (total === 0) return 'La solicitud no tiene planos, fotos ni modelos 3D.'
  return total === 1 ? '1 archivo adjunto.' : `${total} archivos adjuntos.`
}

/** Días corridos desde el vencimiento más reciente de sus cotizaciones; `null` si ninguna se emitió. */
function daysSinceLastExpiry(request: QuotationRequest): number | null {
  const last = request.quotations
    .flatMap((quotation) => (quotation.expiresAt ? [quotation.expiresAt.slice(0, 10)] : []))
    .sort()
    .at(-1)
  if (!last) return null
  return Math.round((Date.parse(todayInCordoba()) - Date.parse(last)) / 86_400_000)
}

/**
 * El aviso de arriba del detalle: desestimada, concretada u ofertas vencidas
 * (este último, solo para quien cotiza). `null` si no corresponde ninguno.
 */
export function requestNotice(request: QuotationRequest, canQuote: boolean): string | null {
  if (request.status === 'DISMISSED' && request.dismissal) {
    const { at, by, reason } = request.dismissal
    const [day, time] = formatDateTime(at).split(' ')
    const closedReason = /[.!?]$/.test(reason) ? reason : `${reason}.`
    return (
      `Solicitud desestimada el ${day} a las ${time} por ${personFullName(by)}. Motivo: ${closedReason} ` +
      'No admite nuevas cotizaciones: un nuevo pedido del cliente se registra como una nueva solicitud.'
    )
  }
  if (request.status === 'CONCLUDED') {
    return 'Solicitud concretada: todas sus cotizaciones están en un estado final y al menos una fue adjudicada. No admite nuevas cotizaciones.'
  }
  if (request.status === 'DISMISSED') {
    // Sin el registro de la desestimación no se inventa fecha, usuario ni motivo.
    return 'Solicitud desestimada. No admite nuevas cotizaciones: un nuevo pedido del cliente se registra como una nueva solicitud.'
  }
  if (canQuote && request.expiredOffersWarning) {
    return `Todas las cotizaciones de esta solicitud ${expiredSince(daysSinceLastExpiry(request))}. Decidí si creás una nueva cotización o si la desestimás.`
  }
  return null
}

/** "vencieron hace 1 día", "vencieron hace 3 días"; "vencieron hoy" o "están vencidas" si no hay días que contar. */
function expiredSince(days: number | null): string {
  if (days === null) return 'están vencidas'
  if (days <= 0) return 'vencieron hoy'
  return days === 1 ? 'vencieron hace 1 día' : `vencieron hace ${days} días`
}

export interface HistoryLine {
  when: string
  what: string
  who: string
  note: string | null
}

const isFirstQuotation = (entry: RequestHistoryEntry) =>
  entry.quotationCode === null && entry.from === 'PENDING' && entry.to === 'IN_QUOTATION'

const isCreation = (entry: RequestHistoryEntry) => entry.quotationCode !== null && entry.from === null

/**
 * El historial, en el orden de la API. Crear la primera cotización son dos
 * cambios a la misma hora (la cotización y la solicitud): van en una sola línea,
 * "COT-120-1 creada · En cotización". Si el borrador que la pasó a En cotización
 * se eliminó, el cambio de la solicitud queda en su propia línea.
 */
export function historyLines(request: QuotationRequest): HistoryLine[] {
  const { history } = request
  const opensQuotation = (entry: RequestHistoryEntry) =>
    isCreation(entry) && history.some((other) => isFirstQuotation(other) && other.at === entry.at)

  return history
    .filter((entry) => !(isFirstQuotation(entry) && history.some((other) => isCreation(other) && other.at === entry.at)))
    .map((entry) => ({
      when: formatDateTime(entry.at),
      what: changeLabel(entry) + (opensQuotation(entry) ? ` · ${REQUEST_STATUS_LABEL.IN_QUOTATION}` : ''),
      who: entry.actor === 'USER' && entry.user ? personFullName(entry.user) : 'Sistema (control diario)',
      note: noteOf(entry, request),
    }))
}

function changeLabel({ quotationCode, from, to }: RequestHistoryEntry): string {
  if (quotationCode !== null) {
    return from === null ? `${quotationCode} creada` : `${quotationCode}: ${quotationLabel(from)} → ${quotationLabel(to)}`
  }
  if (from === null) return `Registrada · ${requestLabel(to)}`
  return to === 'DISMISSED' ? requestLabel(to) : `${requestLabel(from)} → ${requestLabel(to)}`
}

function noteOf({ quotationCode, from, reason }: RequestHistoryEntry, request: QuotationRequest): string | null {
  if (reason) return `Motivo: ${reason}`
  return quotationCode === null && from === null ? `Asignada a ${personFullName(request.assignee)}.` : null
}

// El historial trae el estado como texto: es de la solicitud o de la cotización.
const requestLabel = (status: string) => REQUEST_STATUS_LABEL[status as QuotationRequestStatus] ?? status
const quotationLabel = (status: string) =>
  QUOTATION_STATUS[status as RequestQuotationSummary['status']]?.label ?? status

/** "vence 26/11/2026"; `null` hasta que se emite. */
export function expiryLabel(quotation: RequestQuotationSummary): string | null {
  return quotation.expiresAt ? `vence ${formatDay(quotation.expiresAt.slice(0, 10))}` : null
}
