import { Button, Modal } from '@/shared/components/ui'
import { roundMoney } from '@/shared/lib/money'
import type { PurchaseOrderCreate, Quotation } from '../types/quotation'
import { formatAmount, formatWeekdayDate } from '../utils/format'
import { awardedStatusLabel, informalReference } from '../utils/purchaseOrder'

interface ConfirmPurchaseOrderModalProps {
  quotation: Quotation
  /** El cuerpo que se va a enviar, ya validado. */
  input: PurchaseOrderCreate
  saving: boolean
  onBack: () => void
  onConfirm: () => void
}

/**
 * El resumen antes de registrar la orden de compra (CU-23, paso 8): la orden,
 * la fecha, los ítems adjudicados, el total y el estado al que pasa la
 * cotización, con el aviso de que la orden es única (prototipo, `ocContinuar`).
 */
export function ConfirmPurchaseOrderModal({ quotation, input, saving, onBack, onConfirm }: ConfirmPurchaseOrderModalProps) {
  const awardedIds = new Set(input.items.map((item) => item.itemId))
  const awarded = quotation.items.filter((item) => awardedIds.has(item.id))
  const notAwarded = quotation.items.filter((item) => !awardedIds.has(item.id))
  const prices = new Map(input.items.map((item) => [item.itemId, item.agreedUnitPrice]))
  const total = roundMoney(
    awarded.reduce((sum, item) => sum + roundMoney((prices.get(item.id) ?? 0) * item.quantity), 0),
  )

  const rows = [
    {
      label: 'Orden de compra',
      value: input.type === 'INFORMAL' ? `Informal · ${informalReference(quotation)}` : (input.number ?? ''),
    },
    { label: 'Fecha', value: formatWeekdayDate(input.date) },
    { label: 'Ítems adjudicados', value: awarded.map((item) => `Ítem ${item.position}`).join(', ') },
    { label: 'Total', value: formatAmount(quotation.currency, total) },
    {
      label: 'Cotización',
      value: `${quotation.code} pasa a ${awardedStatusLabel(awarded.length, quotation.items.length)}`,
    },
  ]

  const leftOut = notAwarded.length
    ? ` Los ítems no seleccionados (${notAwarded.map((item) => `ítem ${item.position}`).join(', ')}) no podrán adjudicarse después.`
    : ''

  return (
    <Modal
      open
      onClose={onBack}
      title="Registrar orden de compra"
      footer={
        <>
          <Button variant="outline" onClick={onBack} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={saving}>
            Registrar orden de compra
          </Button>
        </>
      }
    >
      <p>Revisá el resumen antes de confirmar.</p>
      <dl className="issue-summary">
        {rows.map((row) => (
          <div key={row.label} className="issue-summary__row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="form-notice form-notice--warning">
        {`La orden de compra es única para esta cotización.${leftOut} Los precios pactados no podrán modificarse.`}
      </p>
    </Modal>
  )
}
