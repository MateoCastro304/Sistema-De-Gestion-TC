import { Button } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { formatAmount, formatPercentage, formatWeekdayDate } from '../utils/format'

interface QuotationSummaryProps {
  quotation: Quotation
  /** Solo en un borrador. */
  onIssue?: () => void
}

/** Cuándo vence: el vencimiento real, o el proyectado si se emitiera hoy (prototipo, `res.vence`). */
function expiryText(quotation: Quotation): string | null {
  if (quotation.expiresAt) {
    const verb = quotation.status === 'EXPIRED' ? 'Venció el' : 'Vence el'
    return `${verb} ${formatWeekdayDate(quotation.expiresAt)}.`
  }
  if (quotation.projectedExpiresAt) {
    return `Si se emite hoy, vence el ${formatWeekdayDate(quotation.projectedExpiresAt)} (${quotation.validityDays} días hábiles; los feriados cuentan como hábiles).`
  }
  return null
}

/** El resumen de importes de la cotización, con el botón para emitirla. Como el costado del prototipo. */
export function QuotationSummary({ quotation, onIssue }: QuotationSummaryProps) {
  const amount = (value: number) => formatAmount(quotation.currency, value)
  const { totals } = quotation
  const downPayment = quotation.commercialConditions?.downPaymentPercentage
  const expiry = expiryText(quotation)

  return (
    <aside className="detail-aside">
      <section className="card card--dark">
        <h2 className="card__title">Resumen</h2>
        <div className="request-summary__rows">
          <div className="request-summary__row">
            <span>Subtotal</span>
            <strong>{amount(totals.subtotal)}</strong>
          </div>
          <div className="request-summary__row">
            <span>Descuentos</span>
            <strong>{totals.discountTotal ? `− ${amount(totals.discountTotal)}` : amount(0)}</strong>
          </div>
          <span className="request-summary__divider" aria-hidden="true" />
          <div className="quotation-summary__final-block">
            <span className="request-summary__label">Precio final</span>
            <span className="quotation-summary__final">{amount(totals.finalPrice)}</span>
          </div>
          <div className="request-summary__row">
            <span>{downPayment ? `Seña · ${formatPercentage(downPayment)}` : 'Seña'}</span>
            <strong>
              {downPayment && totals.downPaymentAmount !== null ? amount(totals.downPaymentAmount) : 'Sin seña'}
            </strong>
          </div>
          {expiry && <span className="quotation-summary__expiry">{expiry}</span>}
        </div>
        {onIssue && (
          <Button block onClick={onIssue}>
            Emitir cotización
          </Button>
        )}
      </section>
    </aside>
  )
}
