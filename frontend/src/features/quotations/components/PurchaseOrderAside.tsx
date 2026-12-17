import { Button, ValueOrDash } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { formatAmount, formatWeekdayDate } from '../utils/format'
import { awardedStatusLabel, workOrderCountLabel } from '../utils/purchaseOrder'

interface PurchaseOrderAsideProps {
  quotation: Quotation
  /** Cuántos ítems están tildados. */
  selected: number
  /** El total de la orden con los precios pactados válidos de los ítems tildados. */
  total: number
  onCancel: () => void
}

/**
 * El costado "Resumen" de la orden de compra: cuántos ítems se adjudican, a
 * qué estado pasa la cotización, cuántas órdenes de trabajo se crean y el
 * total. "Registrar orden de compra" envía el formulario.
 */
export function PurchaseOrderAside({ quotation, selected, total, onCancel }: PurchaseOrderAsideProps) {
  const count = quotation.items.length
  return (
    <aside className="detail-aside">
      <section className="card card--dark">
        <h2 className="card__title">Resumen</h2>
        <div className="request-summary__rows">
          <div className="request-summary__row">
            <span>Ítems adjudicados</span>
            <strong>{`${selected} de ${count}`}</strong>
          </div>
          <div className="request-summary__row">
            <span>La cotización pasa a</span>
            <strong>
              <ValueOrDash value={selected ? awardedStatusLabel(selected, count) : null} />
            </strong>
          </div>
          <div className="request-summary__row">
            <span>Se crean</span>
            <strong>{workOrderCountLabel(selected)}</strong>
          </div>
          <span className="request-summary__divider" />
          <div className="quotation-summary__final-block">
            <span className="request-summary__label">Total de la orden</span>
            <span className="quotation-summary__final">{formatAmount(quotation.currency, total)}</span>
          </div>
          {quotation.expiresAt && (
            <span className="quotation-summary__expiry">{`La oferta vence el ${formatWeekdayDate(quotation.expiresAt)}.`}</span>
          )}
        </div>
        <Button type="submit" block>
          Registrar orden de compra
        </Button>
        <Button variant="outline" block onClick={onCancel}>
          Cancelar
        </Button>
      </section>
    </aside>
  )
}
