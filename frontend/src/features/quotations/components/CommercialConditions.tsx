import { useNavigate } from 'react-router'
import { Button } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { formatAmount, formatPercentage } from '../utils/format'

const NO_ITEMS_NOTE = 'Disponible cuando la cotización tenga al menos un ítem.'

interface CommercialConditionsProps {
  /** El detalle de la consulta (CU-15): sin el botón de carga ni siquiera en un borrador. */
  readOnly?: boolean
  quotation: Quotation
}

/**
 * Las condiciones comerciales de la cotización, en solo lectura y, en un
 * borrador, con el botón para cargarlas o editarlas (HU-14.3). Sin ítems el
 * botón se ve deshabilitado, con su nota (prototipo; decisión del
 * desarrollador).
 */
export function CommercialConditions({ quotation, readOnly = false }: CommercialConditionsProps) {
  const navigate = useNavigate()
  const editable = quotation.status === 'DRAFT' && !readOnly
  const conditions = quotation.commercialConditions
  const hasItems = quotation.items.length > 0
  const discountedItems = quotation.items.filter((item) => item.discount)

  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Condiciones comerciales</h2>
        {editable && (
          <Button
            variant="secondary"
            className="quotation-card__action"
            onClick={() => void navigate(`/cotizar/borrador/${quotation.id}/condiciones`)}
            disabled={!hasItems}
            title={hasItems ? undefined : NO_ITEMS_NOTE}
          >
            {conditions ? 'Editar condiciones' : 'Cargar condiciones'}
          </Button>
        )}
      </div>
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
          {discountedItems.map((item) => (
            <div key={item.id} className="field card__full">
              <span className="field__label">Descuento del ítem {item.position}</span>
              <span className="field__value">
                {item.discount && `${formatPercentage(item.discount.percentage)} · ${item.discount.reason}`}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="field__value field__value--text field__value--muted">Sin condiciones comerciales registradas.</p>
      )}
      {editable && !hasItems && <p className="field__value field__value--text field__value--muted">{NO_ITEMS_NOTE}</p>}
    </section>
  )
}
