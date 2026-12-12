import { roundMoney } from '@/shared/lib/money'
import type { QuotationItem } from '../types/quotation'
import { formatPercentage } from './format'

/**
 * Vista previa de los precios mientras se cargan las condiciones comerciales
 * (CU-14.3). Usa las fórmulas del contrato (§3.13, "Cálculo de costos y
 * precios"): cada resultado se redondea a dos decimales, primero el descuento
 * general y después el del ítem. Los importes que valen son los que devuelve
 * la API al registrar.
 */

/** Los porcentajes que se aplican; `null` es "sin descuento" o "sin seña". */
export interface PreviewDiscounts {
  general: number | null
  /** Descuento propio de cada ítem, por id. */
  byItem: Record<number, number | null>
  downPayment: number | null
}

export interface ItemPrice {
  item: QuotationItem
  /** Costo total del ítem: el precio sin descuentos (RN24). */
  cost: number
  generalPercentage: number | null
  itemPercentage: number | null
  /** Con el descuento general. */
  afterGeneral: number
  /** Con los dos descuentos. */
  net: number
  /** Lo que le saca el descuento propio del ítem, después del general. */
  itemDiscountAmount: number
  unitPrice: number
  totalPrice: number
  grossTotalPrice: number
}

export interface PricePreview {
  items: ItemPrice[]
  subtotal: number
  /** Lo que sacó el descuento general en todos los ítems. */
  generalDiscountTotal: number
  /** Lo que sacaron los descuentos propios de los ítems. */
  itemDiscountTotal: number
  discountTotal: number
  finalPrice: number
  downPaymentAmount: number | null
}

const applyDiscount = (value: number, percentage: number | null) =>
  percentage === null ? value : roundMoney(value * (1 - percentage / 100))

function priceItem(item: QuotationItem, discounts: PreviewDiscounts): ItemPrice {
  // El EC siempre recibe el desglose (D-65); si faltara, el precio bruto es el mismo costo.
  const cost = item.costs?.totalCost ?? item.grossTotalPrice
  const itemPercentage = discounts.byItem[item.id] ?? null
  const afterGeneral = applyDiscount(cost, discounts.general)
  const net = applyDiscount(afterGeneral, itemPercentage)
  const unitPrice = roundMoney(net / item.quantity)
  const grossUnitPrice = roundMoney(cost / item.quantity)
  return {
    item,
    cost,
    generalPercentage: discounts.general,
    itemPercentage,
    afterGeneral,
    net,
    itemDiscountAmount: roundMoney(afterGeneral - net),
    unitPrice,
    totalPrice: roundMoney(unitPrice * item.quantity),
    grossTotalPrice: roundMoney(grossUnitPrice * item.quantity),
  }
}

export function previewPrices(items: QuotationItem[], discounts: PreviewDiscounts): PricePreview {
  const priced = items.map((item) => priceItem(item, discounts))
  const subtotal = roundMoney(priced.reduce((sum, p) => sum + p.grossTotalPrice, 0))
  const finalPrice = roundMoney(priced.reduce((sum, p) => sum + p.totalPrice, 0))
  return {
    items: priced,
    subtotal,
    generalDiscountTotal: roundMoney(priced.reduce((sum, p) => sum + p.cost - p.afterGeneral, 0)),
    itemDiscountTotal: roundMoney(priced.reduce((sum, p) => sum + p.itemDiscountAmount, 0)),
    discountTotal: roundMoney(subtotal - finalPrice),
    finalPrice,
    downPaymentAmount: discounts.downPayment === null ? null : roundMoney((finalPrice * discounts.downPayment) / 100),
  }
}

/**
 * El cálculo de un ítem, como lo muestra el prototipo (`lineaPrecio`):
 * "$ 100.000,00 − 3 % = $ 97.000,00 − 10 % = $ 87.300,00 ÷ 1 = $ 87.300,00 c/u · total $ 87.300,00".
 */
export function priceLine(price: ItemPrice, amount: (value: number) => string): string {
  const general =
    price.generalPercentage === null
      ? ''
      : ` − ${formatPercentage(price.generalPercentage)} = ${amount(price.afterGeneral)}`
  const own =
    price.itemPercentage === null ? '' : ` − ${formatPercentage(price.itemPercentage)} = ${amount(price.net)}`
  return (
    `${amount(price.cost)}${general}${own} ÷ ${price.item.quantity} = ${amount(price.unitPrice)} c/u` +
    ` · total ${amount(price.totalPrice)}`
  )
}
