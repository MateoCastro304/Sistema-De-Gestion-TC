import { z } from 'zod'
import { parseMoney } from '@/shared/lib/money'
import type { CommercialConditionsInput, Discount, Quotation } from '../types/quotation'
import type { PreviewDiscounts } from '../utils/pricing'

/**
 * Condiciones comerciales de un borrador (CU-14.3). Los porcentajes son texto
 * porque el usuario los escribe con coma decimal; se pasan a número al armar
 * el cuerpo. Mensajes del contrato (§3.14) y del prototipo (`validarCc`):
 *   - un porcentaje con más de dos decimales usa el mensaje de rango
 *     (decisión del desarrollador, duda 5);
 *   - la condición de pago con solo espacios cuenta como vacía (duda 6);
 *   - condición de pago y motivo tienen tope de 200 caracteres: el campo no
 *     deja escribir más (duda 4), así que no hay mensaje.
 */

export const MAX_CONDITIONS_TEXT = 200

export const CONDITIONS_MESSAGES = {
  paymentTerms: 'La condición de pago es obligatoria',
  reason: 'El motivo del descuento es obligatorio',
  percentageMissing: 'Ingresá el porcentaje del descuento',
  percentageInvalid: 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)',
}

/** De 0,01 a 99,99 con hasta dos decimales (RN26, RN27), o `null` si no lo es. */
export function parsePercentage(text: string): number | null {
  const parsed = parseMoney(text)
  return parsed.ok && parsed.value < 100 ? parsed.value : null
}

/** 30 → "30"; 2.5 → "2,50" (prototipo, `pctTxt`). */
function percentageText(value: number): string {
  const decimals = Number.isInteger(value) ? 0 : 2
  return value.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: 2 })
}

const blank = (text: string) => text.trim() === ''

const discountFields = z.object({ percentage: z.string(), reason: z.string() })

type DiscountFields = z.infer<typeof discountFields>

/** Porcentaje y motivo van juntos; un porcentaje escrito tiene que ser válido. */
function checkDiscount(discount: DiscountFields, path: (string | number)[], ctx: z.RefinementCtx) {
  const hasPercentage = !blank(discount.percentage)
  const hasReason = !blank(discount.reason)
  if (hasPercentage && parsePercentage(discount.percentage) === null) {
    ctx.addIssue({ code: 'custom', path: [...path, 'percentage'], message: CONDITIONS_MESSAGES.percentageInvalid })
  }
  if (hasPercentage && !hasReason) {
    ctx.addIssue({ code: 'custom', path: [...path, 'reason'], message: CONDITIONS_MESSAGES.reason })
  }
  if (!hasPercentage && hasReason) {
    ctx.addIssue({ code: 'custom', path: [...path, 'percentage'], message: CONDITIONS_MESSAGES.percentageMissing })
  }
}

export const commercialConditionsSchema = z
  .object({
    paymentTerms: z.string(),
    general: discountFields,
    /** Uno por ítem, en el orden de la cotización. */
    items: z.array(discountFields.extend({ itemId: z.number() })),
    downPayment: z.string(),
  })
  .superRefine((values, ctx) => {
    if (blank(values.paymentTerms)) {
      ctx.addIssue({ code: 'custom', path: ['paymentTerms'], message: CONDITIONS_MESSAGES.paymentTerms })
    }
    checkDiscount(values.general, ['general'], ctx)
    values.items.forEach((discount, index) => checkDiscount(discount, ['items', index], ctx))
    if (!blank(values.downPayment) && parsePercentage(values.downPayment) === null) {
      ctx.addIssue({ code: 'custom', path: ['downPayment'], message: CONDITIONS_MESSAGES.percentageInvalid })
    }
  })

export type CommercialConditionsValues = z.infer<typeof commercialConditionsSchema>

const emptyDiscount = (): DiscountFields => ({ percentage: '', reason: '' })

const discountToFields = (discount: Discount | null): DiscountFields =>
  discount ? { percentage: percentageText(discount.percentage), reason: discount.reason } : emptyDiscount()

/**
 * Lo que propone el formulario: las condiciones registradas o, la primera
 * vez, la condición de pago de la fábrica (vacía si no tiene). Contrato
 * §3.14, "Lo que resuelve el cliente".
 */
export function toConditionsForm(quotation: Quotation): CommercialConditionsValues {
  const conditions = quotation.commercialConditions
  return {
    paymentTerms: conditions ? conditions.paymentTerms : (quotation.request.factory.paymentTerms ?? ''),
    general: discountToFields(conditions?.generalDiscount ?? null),
    items: quotation.items.map((item) => ({ itemId: item.id, ...discountToFields(item.discount) })),
    downPayment: conditions?.downPaymentPercentage ? percentageText(conditions.downPaymentPercentage) : '',
  }
}

/**
 * Los porcentajes que se pueden aplicar, para la vista previa. Lo que todavía
 * no es válido se toma como "sin descuento", igual que el prototipo.
 */
export function toPreviewDiscounts(values: CommercialConditionsValues): PreviewDiscounts {
  return {
    general: parsePercentage(values.general.percentage),
    byItem: Object.fromEntries(values.items.map((item) => [item.itemId, parsePercentage(item.percentage)])),
    downPayment: parsePercentage(values.downPayment),
  }
}

/** Un descuento que el schema ya validó, o `null` si no se cargó. */
function toDiscount(fields: DiscountFields): Discount | null {
  const percentage = parsePercentage(fields.percentage)
  return percentage === null ? null : { percentage, reason: fields.reason.trim() }
}

/** El cuerpo del `PUT`: reemplazo completo, lo que no se cargó no viaja con valor. */
export function toConditionsInput(values: CommercialConditionsValues): CommercialConditionsInput {
  return {
    paymentTerms: values.paymentTerms.trim(),
    generalDiscount: toDiscount(values.general),
    itemDiscounts: values.items.flatMap((item) => {
      const discount = toDiscount(item)
      return discount ? [{ itemId: item.itemId, ...discount }] : []
    }),
    downPaymentPercentage: parsePercentage(values.downPayment),
  }
}

type ConditionsField =
  | 'paymentTerms'
  | 'general.percentage'
  | 'general.reason'
  | 'downPayment'
  | `items.${number}.percentage`
  | `items.${number}.reason`

/**
 * El campo del formulario que corresponde a un `details[].field` de un `400`.
 * `itemDiscounts[i]` es el i-ésimo descuento enviado, no el i-ésimo ítem.
 * `null` si no tiene campo en la pantalla (por ejemplo, `itemId`).
 */
export function toFormField(field: string, input: CommercialConditionsInput, values: CommercialConditionsValues): ConditionsField | null {
  if (field === 'paymentTerms') return 'paymentTerms'
  if (field === 'downPaymentPercentage') return 'downPayment'
  if (field === 'generalDiscount.percentage' || field === 'generalDiscount.reason') {
    return field.replace('generalDiscount', 'general') as ConditionsField
  }
  const match = /^itemDiscounts\[(\d+)\]\.(percentage|reason)$/.exec(field)
  if (!match) return null
  const itemId = input.itemDiscounts?.[Number(match[1])]?.itemId
  const index = values.items.findIndex((item) => item.itemId === itemId)
  return index === -1 ? null : `items.${index}.${match[2] as 'percentage' | 'reason'}`
}
