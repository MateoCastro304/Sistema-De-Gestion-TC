import type { Quotation } from '../types/quotation'
import { formatAmount, formatPercentage } from '../utils/format'

interface CommercialConditionsProps {
  quotation: Quotation
}

/**
 * Las condiciones comerciales, en solo lectura. Cargarlas y modificarlas es
 * de HU-14.3.
 */
export function CommercialConditions({ quotation }: CommercialConditionsProps) {
  const conditions = quotation.commercialConditions

  return (
    <section className="card">
      <h2 className="card__title">Condiciones comerciales</h2>
      {conditions ? (
        <div className="card__grid card__grid--2">
          <div className="field card__full">
            <span className="field__label">Condición de pago</span>
            <span className="field__value">{conditions.paymentTerms}</span>
          </div>
          <div className="field">
            <span className="field__label">Descuento general</span>
            <span className="field__value">
              {conditions.generalDiscount
                ? `${formatPercentage(conditions.generalDiscount.percentage)} · ${conditions.generalDiscount.reason}`
                : 'Sin descuento general'}
            </span>
          </div>
          <div className="field">
            <span className="field__label">Seña</span>
            <span className="field__value">
              {conditions.downPaymentPercentage && quotation.totals.downPaymentAmount !== null
                ? `${formatPercentage(conditions.downPaymentPercentage)} · ${formatAmount(quotation.currency, quotation.totals.downPaymentAmount)}`
                : 'Sin seña'}
            </span>
          </div>
        </div>
      ) : (
        <p className="field__value field__value--text field__value--muted">Sin condiciones comerciales registradas.</p>
      )}
    </section>
  )
}
