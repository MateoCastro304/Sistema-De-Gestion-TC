import type { Quotation, QuotationComponent, QuotationItem } from '../types/quotation'

/**
 * Cuentas de la orden de compra (CU-23) que la pantalla muestra antes de
 * registrar, igual que el prototipo: la entrega pactada, la referencia de una
 * orden informal, el vencimiento y el estado al que pasa la cotización.
 */

/** Suma días hábiles (lunes a viernes) a una fecha `AAAA-MM-DD` (RN38). */
export function addBusinessDays(date: string, days: number): string {
  const current = new Date(`${date}T12:00:00.000Z`)
  let added = 0
  while (added < days) {
    current.setUTCDate(current.getUTCDate() + 1)
    const weekday = current.getUTCDay()
    if (weekday !== 0 && weekday !== 6) added++
  }
  return current.toISOString().slice(0, 10)
}

/** La entrega pactada de un ítem: la fecha de la orden más su plazo en días hábiles. */
export function agreedDeliveryDate(orderDate: string, item: Pick<QuotationItem, 'deliveryDays'>): string {
  return addBusinessDays(orderDate, item.deliveryDays)
}

/** Una orden informal no lleva número: se identifica con `OCI-` y el número de la cotización. */
export function informalReference(quotation: Pick<Quotation, 'code'>): string {
  return `OCI-${quotation.code}`
}

/** La emisión de la cotización (`AAAA-MM-DD`): la fecha de la orden no puede ser anterior. */
export function issuedOn(quotation: Pick<Quotation, 'quotedAt'>): string {
  return (quotation.quotedAt ?? '').slice(0, 10)
}

/**
 * La oferta ya venció, aunque el control diario todavía no la haya marcado
 * como Vencido. El día del vencimiento todavía se puede adjudicar (§3.16).
 */
export function isOfferExpired(quotation: Pick<Quotation, 'expiresAt'>, today: string): boolean {
  return quotation.expiresAt !== null && quotation.expiresAt.slice(0, 10) < today
}

/** Cuántos componentes tiene un conjunto, en todos sus niveles (prototipo, `contarComps`). */
export function countComponents(components: QuotationComponent[]): number {
  return components.reduce((total, component) => total + 1 + countComponents(component.components), 0)
}

/** "Adjudicado" con todos los ítems; "Adjudicado parcial" con algunos. */
export function awardedStatusLabel(selected: number, total: number): string {
  return selected === total ? 'Adjudicado' : 'Adjudicado parcial'
}

/** "1 orden de trabajo", "3 órdenes de trabajo". */
export function workOrderCountLabel(count: number): string {
  return count === 1 ? '1 orden de trabajo' : `${count} órdenes de trabajo`
}

/** Corta un texto largo en la última palabra entera y le agrega "…" (prototipo, `corto`). */
export function shortText(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`
}

/**
 * El aviso al registrar (prototipo, `ocRegistrar`): "Orden de compra
 * registrada. COT-111-1 pasó a Adjudicado y se crearon las órdenes de trabajo
 * OT-0005, OT-0006."
 */
export function registeredMessage(quotation: Quotation, statusLabel: string): string {
  const codes = quotation.items.flatMap((item) => (item.awarded && item.workOrder ? [item.workOrder.code] : []))
  const created = codes.length === 1 ? 'se creó la orden de trabajo' : 'se crearon las órdenes de trabajo'
  return `Orden de compra registrada. ${quotation.code} pasó a ${statusLabel} y ${created} ${codes.join(', ')}.`
}
