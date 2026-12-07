import { Button, Modal } from '@/shared/components/ui'
import type { CommercialConditionsInput } from '../types/quotation'
import { formatPercentage } from '../utils/format'
import { priceLine, type PricePreview } from '../utils/pricing'

interface ConfirmConditionsModalProps {
  input: CommercialConditionsInput
  preview: PricePreview
  amount: (value: number) => string
  saving: boolean
  onBack: () => void
  onConfirm: () => void
}

/**
 * "Confirmar condiciones" (CU-14.3, pasos 6 y 7): el resumen de lo cargado.
 * Recién al confirmarlo se llama a la API; "Volver a editar" no registra nada
 * (escenario 11). Textos y cálculos del prototipo (`ccContinuar`).
 */
export function ConfirmConditionsModal({ input, preview, amount, saving, onBack, onConfirm }: ConfirmConditionsModalProps) {
  const { generalDiscount, downPaymentPercentage } = input
  const reasonOf = (itemId: number) => input.itemDiscounts?.find((discount) => discount.itemId === itemId)?.reason

  const rows = [
    { label: 'Condición de pago', value: input.paymentTerms },
    {
      label: 'Descuento general',
      value: generalDiscount
        ? `${formatPercentage(generalDiscount.percentage)} · ${generalDiscount.reason}`
        : 'Sin descuento general',
    },
    ...preview.items.map((price) => ({
      label:
        `Ítem ${price.item.position} · ${price.item.description}` +
        (price.itemPercentage === null
          ? ''
          : ` · desc. ${formatPercentage(price.itemPercentage)} (${reasonOf(price.item.id)})`),
      value: priceLine(price, amount),
    })),
    {
      label: 'Precio final',
      value: `${preview.items.map((price) => amount(price.totalPrice)).join(' + ')} = ${amount(preview.finalPrice)}`,
    },
    {
      label: 'Seña',
      value:
        downPaymentPercentage && preview.downPaymentAmount !== null
          ? `${amount(preview.finalPrice)} × ${formatPercentage(downPaymentPercentage)} = ${amount(preview.downPaymentAmount)}`
          : 'Sin seña',
    },
  ]

  return (
    <Modal
      open
      onClose={onBack}
      size="lg"
      title="Confirmar condiciones"
      footer={
        <>
          <Button variant="outline" onClick={onBack} disabled={saving}>
            Volver a editar
          </Button>
          <Button onClick={onConfirm} disabled={saving}>
            {saving ? 'Registrando…' : 'Confirmar condiciones'}
          </Button>
        </>
      }
    >
      <p>Revisá el resumen. Recién al confirmar se registran la condición de pago, los descuentos, la seña y los precios.</p>
      <dl className="issue-summary issue-summary--single issue-summary--boxed">
        {rows.map((row) => (
          <div key={row.label} className="issue-summary__row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
