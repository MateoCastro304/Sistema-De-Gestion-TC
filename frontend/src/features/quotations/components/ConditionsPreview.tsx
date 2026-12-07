import { cn } from '@/shared/lib/cn'
import { formatPercentage } from '../utils/format'
import type { PricePreview } from '../utils/pricing'

interface ConditionsPreviewProps {
  preview: PricePreview
  downPaymentPercentage: number | null
  amount: (value: number) => string
}

/**
 * El resumen al costado de las condiciones comerciales: cómo quedan los
 * precios con lo que se está cargando. Es una vista previa: nada se registra
 * hasta confirmar (contrato §3.14). Filas y textos del prototipo 3.2
 * (`cc.res` y `cc.items`): cada ítem con su descuento propio, y los
 * descuentos separados en general y por ítem.
 */
export function ConditionsPreview({ preview, downPaymentPercentage, amount }: ConditionsPreviewProps) {
  // El descuento general es el mismo para todos los ítems.
  const generalPercentage = preview.items[0]?.generalPercentage ?? null
  const minus = (value: number) => `− ${amount(value)}`

  return (
    <aside className="detail-aside">
      <section className="card card--dark">
        <h2 className="card__title">Resumen</h2>
        <div className="request-summary__rows">
          <div className="conditions-summary__items">
            <span className="request-summary__label">Ítems</span>
            {preview.items.map((price) => {
              const ownPercentage = price.itemPercentage
              return (
                <div key={price.item.id} className="conditions-summary__item">
                  <span className="conditions-summary__position">{price.item.position}</span>
                  <span className="conditions-summary__item-text">
                    <span className="conditions-summary__item-name">{price.item.description}</span>
                    <span className="conditions-summary__item-qty">
                      {price.item.quantity} u. × {amount(price.unitPrice)}
                    </span>
                  </span>
                  <strong className="conditions-summary__item-total">{amount(price.totalPrice)}</strong>
                  <span
                    className={cn(
                      'conditions-summary__item-discount',
                      ownPercentage !== null && 'conditions-summary__item-discount--on',
                    )}
                  >
                    {ownPercentage !== null
                      ? `Descuento ${formatPercentage(ownPercentage)} · ${minus(price.itemDiscountAmount)}`
                      : 'Sin descuento propio'}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="request-summary__row">
            <span>Subtotal sin descuentos</span>
            <strong>{amount(preview.subtotal)}</strong>
          </div>
          <div className="request-summary__row">
            <span>
              {generalPercentage === null
                ? 'Descuento general'
                : `Descuento general · ${formatPercentage(generalPercentage)}`}
            </span>
            <strong>{generalPercentage === null ? 'Sin descuento' : minus(preview.generalDiscountTotal)}</strong>
          </div>
          <div className="request-summary__row">
            <span>Descuentos por ítem</span>
            <strong>{preview.itemDiscountTotal ? minus(preview.itemDiscountTotal) : 'Sin descuentos'}</strong>
          </div>
          <div className="request-summary__row conditions-summary__total-discount">
            <span>Total de descuentos</span>
            <strong>{preview.discountTotal ? minus(preview.discountTotal) : amount(0)}</strong>
          </div>
          <div className="quotation-summary__final-block">
            <span className="request-summary__label">Precio final</span>
            <span className="quotation-summary__final">{amount(preview.finalPrice)}</span>
          </div>
          <div className="conditions-summary__down-payment">
            <span className="conditions-summary__down-payment-text">
              <span className="conditions-summary__down-payment-label">
                {downPaymentPercentage ? `Seña · ${formatPercentage(downPaymentPercentage)}` : 'Seña'}
              </span>
              <span className="conditions-summary__down-payment-note">A cobrar por adelantado</span>
            </span>
            <strong className="conditions-summary__down-payment-value">
              {preview.downPaymentAmount === null ? 'Sin seña' : amount(preview.downPaymentAmount)}
            </strong>
          </div>
          <span className="quotation-summary__expiry">Vista previa: se registra recién al confirmar el resumen.</span>
        </div>
      </section>
    </aside>
  )
}
