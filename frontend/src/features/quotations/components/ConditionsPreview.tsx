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
 * hasta confirmar (contrato §3.14).
 */
export function ConditionsPreview({ preview, downPaymentPercentage, amount }: ConditionsPreviewProps) {
  return (
    <aside className="detail-aside">
      <section className="card card--dark">
        <h2 className="card__title">Resumen</h2>
        <div className="request-summary__rows">
          {preview.items.map((price) => (
            <div key={price.item.id} className="request-summary__row">
              <span>
                Ítem {price.item.position} · {amount(price.unitPrice)} c/u
              </span>
              <strong>{amount(price.totalPrice)}</strong>
            </div>
          ))}
          <span className="request-summary__divider" aria-hidden="true" />
          <div className="request-summary__row">
            <span>Subtotal</span>
            <strong>{amount(preview.subtotal)}</strong>
          </div>
          <div className="request-summary__row">
            <span>Descuentos</span>
            <strong>{preview.discountTotal ? `− ${amount(preview.discountTotal)}` : amount(0)}</strong>
          </div>
          <span className="request-summary__divider" aria-hidden="true" />
          <div className="quotation-summary__final-block">
            <span className="request-summary__label">Precio final</span>
            <span className="quotation-summary__final">{amount(preview.finalPrice)}</span>
          </div>
          <div className="request-summary__row">
            <span>{downPaymentPercentage ? `Seña · ${formatPercentage(downPaymentPercentage)}` : 'Seña'}</span>
            <strong>{preview.downPaymentAmount === null ? 'Sin seña' : amount(preview.downPaymentAmount)}</strong>
          </div>
          <span className="quotation-summary__expiry">Vista previa: se registra recién al confirmar el resumen.</span>
        </div>
      </section>
    </aside>
  )
}
