import { z } from 'zod'
import { formatMoney, parseMoney, roundMoney } from '@/shared/lib/money'
import type { PurchaseOrderCreate, PurchaseOrderDocument, PurchaseOrderType, Quotation } from '../types/quotation'
import { issuedOn } from '../utils/purchaseOrder'

/**
 * Orden de compra (CU-23). Los mensajes son los del contrato (§3.16) y del
 * prototipo (`validarOC`). Los precios son texto porque el usuario los
 * escribe con coma decimal. Topes del contrato: el número, 60 caracteres;
 * las observaciones, 1000. Los campos no dejan escribir más, así que no tienen
 * mensaje.
 */

export const MAX_PURCHASE_ORDER_NUMBER = 60
export const MAX_PURCHASE_ORDER_NOTES = 1000

export const PURCHASE_ORDER_MESSAGES = {
  number: 'Ingresá el número de la orden de compra',
  document: 'Adjuntá el documento de la orden de compra',
  date: 'Ingresá la fecha de la orden de compra',
  selection: 'Tiene que adjudicarse al menos un ítem',
  priceMissing: 'Ingresá el precio pactado',
  priceInvalid: 'Tiene que ser un número mayor a 0 (hasta dos decimales)',
  notes: 'Ajustaste un precio: las observaciones son obligatorias para justificarlo',
}

/** "La fecha es inválida: tiene que estar entre el 12/11/2026 (emisión de la cotización) y hoy". */
export function dateRangeMessage(issued: string): string {
  const [year, month, day] = issued.split('-')
  return `La fecha es inválida: tiene que estar entre el ${day}/${month}/${year} (emisión de la cotización) y hoy`
}

const blank = (text: string) => text.trim() === ''

const itemFields = z.object({
  itemId: z.number(),
  selected: z.boolean(),
  price: z.string(),
})

const formFields = z.object({
  type: z.enum(['FORMAL', 'INFORMAL']),
  number: z.string(),
  date: z.string(),
  document: z.custom<PurchaseOrderDocument>().nullable(),
  notes: z.string(),
  /** Uno por ítem de primer nivel, en el orden de la cotización. */
  items: z.array(itemFields),
})

export type PurchaseOrderValues = z.infer<typeof formFields>

/** Lo que el formulario necesita saber de la cotización para validar. */
export interface PurchaseOrderContext {
  /** Emisión de la cotización (`AAAA-MM-DD`). */
  issued: string
  /** Hoy en Córdoba (`AAAA-MM-DD`). */
  today: string
  /** El precio unitario cotizado de cada ítem, descuentos incluidos. */
  quotedPrices: Record<number, number>
}

export function purchaseOrderContext(quotation: Quotation, today: string): PurchaseOrderContext {
  return {
    issued: issuedOn(quotation),
    today,
    quotedPrices: Object.fromEntries(quotation.items.map((item) => [item.id, item.unitPrice])),
  }
}

/** El precio pactado, o `null` si todavía no es válido. */
export function agreedPrice(price: string): number | null {
  const parsed = parseMoney(price)
  return parsed.ok ? roundMoney(parsed.value) : null
}

/** El ítem está tildado y su precio pactado es válido y distinto del cotizado. */
export function isAdjusted(item: PurchaseOrderValues['items'][number], context: PurchaseOrderContext): boolean {
  const price = agreedPrice(item.price)
  return item.selected && price !== null && price !== context.quotedPrices[item.itemId]
}

export function purchaseOrderSchema(context: PurchaseOrderContext) {
  return formFields.superRefine((values, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })

    if (values.type === 'FORMAL') {
      if (blank(values.number)) issue(['number'], PURCHASE_ORDER_MESSAGES.number)
      if (!values.document) issue(['document'], PURCHASE_ORDER_MESSAGES.document)
    }

    if (!values.date) issue(['date'], PURCHASE_ORDER_MESSAGES.date)
    else if (values.date < context.issued || values.date > context.today) issue(['date'], dateRangeMessage(context.issued))

    if (!values.items.some((item) => item.selected)) issue(['items', 'root'], PURCHASE_ORDER_MESSAGES.selection)

    values.items.forEach((item, index) => {
      if (!item.selected) return
      const parsed = parseMoney(item.price)
      if (!parsed.ok) {
        issue(
          ['items', index, 'price'],
          parsed.problem === 'missing' ? PURCHASE_ORDER_MESSAGES.priceMissing : PURCHASE_ORDER_MESSAGES.priceInvalid,
        )
      }
    })

    if (values.items.some((item) => isAdjusted(item, context)) && blank(values.notes)) {
      issue(['notes'], PURCHASE_ORDER_MESSAGES.notes)
    }
  })
}

/**
 * Lo que propone la pantalla: orden formal con fecha de hoy, todos los ítems
 * tildados y el precio pactado igual al cotizado (prototipo, `irOC`).
 */
export function toPurchaseOrderForm(quotation: Quotation, today: string): PurchaseOrderValues {
  return {
    type: 'FORMAL',
    number: '',
    date: today,
    document: null,
    notes: '',
    items: quotation.items.map((item) => ({ itemId: item.id, selected: true, price: formatMoney(item.unitPrice) })),
  }
}

/** El cuerpo del `POST …/purchase-order`, con valores que el schema ya validó. */
export function toPurchaseOrderInput(values: PurchaseOrderValues): PurchaseOrderCreate {
  const type: PurchaseOrderType = values.type
  const notes = values.notes.trim()
  return {
    type,
    number: type === 'FORMAL' ? values.number.trim() : null,
    date: values.date,
    documentId: values.document?.id ?? null,
    notes: notes === '' ? null : notes,
    items: values.items
      .filter((item) => item.selected)
      .map((item) => ({ itemId: item.itemId, agreedUnitPrice: agreedPrice(item.price) ?? 0 })),
  }
}
