import type { ReactNode } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Button, Input } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { MAX_CONDITIONS_TEXT, type CommercialConditionsValues } from '../schemas/commercial-conditions.schema'
import type { PricePreview } from '../utils/pricing'
import { ItemDiscountRow } from './ItemDiscountRow'

interface ConditionsFormProps {
  form: UseFormReturn<CommercialConditionsValues>
  quotation: Quotation
  preview: PricePreview
  amount: (value: number) => string
  /** Cancelar y "Ver resumen y confirmar": van al pie de la tarjeta de la seña (prototipo 3.2). */
  actions: ReactNode
}

/**
 * La ayuda de la condición de pago (contrato §3.14 y prototipo): sugerida
 * por la fábrica, o a cargar a mano si la fábrica no tiene.
 */
function paymentTermsHint(quotation: Quotation): string {
  const { legalName, paymentTerms } = quotation.request.factory
  return paymentTerms
    ? `Sugerida según la condición de pago de ${legalName}. La podés modificar.`
    : `${legalName} no tiene condición de pago registrada: ingresala manualmente.`
}

/**
 * Las secciones de las condiciones comerciales (CU-14.3, pasos 2 a 5), como
 * el prototipo: condición de pago, descuento general, descuentos por ítem y
 * seña. Validan al intentar confirmar y, desde ahí, mientras se escribe.
 */
export function ConditionsForm({ form, quotation, preview, amount, actions }: ConditionsFormProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors, isSubmitted },
  } = form
  const [generalPercentage, generalReason, downPayment] = useWatch({
    control,
    name: ['general.percentage', 'general.reason', 'downPayment'],
  })
  const hasGeneral = generalPercentage.trim() !== '' || generalReason.trim() !== ''
  const hasDownPayment = downPayment.trim() !== ''
  const clear = (field: 'general.percentage' | 'general.reason' | 'downPayment') =>
    setValue(field, '', { shouldDirty: true, shouldValidate: isSubmitted })

  return (
    <>
      <section className="card">
        <h2 className="card__title">Condición de pago</h2>
        <Input
          label="Condición de pago"
          required
          placeholder="Ej: 30 días fecha factura"
          maxLength={MAX_CONDITIONS_TEXT}
          hint={paymentTermsHint(quotation)}
          error={errors.paymentTerms?.message}
          {...register('paymentTerms')}
        />
      </section>

      <section className="card">
        <div className="card__head-text">
          <h2 className="card__title">Descuento general</h2>
          <p className="card__subtitle">Se aplica a todos los ítems, antes que el descuento propio de cada ítem.</p>
        </div>
        <div className="conditions-row">
          <Input
            label="Porcentaje"
            inputMode="decimal"
            placeholder="0"
            suffix="%"
            error={errors.general?.percentage?.message}
            {...register('general.percentage')}
          />
          <Input
            label="Motivo"
            placeholder="Ej: cliente frecuente"
            maxLength={MAX_CONDITIONS_TEXT}
            error={errors.general?.reason?.message}
            {...register('general.reason')}
          />
          {hasGeneral && (
            <Button
              variant="outline"
              className="conditions-row__remove"
              onClick={() => {
                clear('general.percentage')
                clear('general.reason')
              }}
            >
              Quitar
            </Button>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card__head-text">
          <h2 className="card__title">Descuentos por ítem</h2>
          <p className="card__subtitle">Opcionales, con su motivo. Cada ítem admite un único descuento.</p>
        </div>
        {preview.items.map((price, index) => (
          <ItemDiscountRow key={price.item.id} form={form} index={index} price={price} amount={amount} />
        ))}
      </section>

      <section className="card">
        <div className="card__head-text">
          <h2 className="card__title">Seña</h2>
          <p className="card__subtitle">Opcional. Se calcula sobre el precio final, después de los descuentos.</p>
        </div>
        {/* Misma grilla que los descuentos, con el lugar del motivo vacío (prototipo): "Quitar" queda alineado. */}
        <div className="conditions-row">
          <Input
            label="Porcentaje de seña"
            inputMode="decimal"
            placeholder="0"
            suffix="%"
            error={errors.downPayment?.message}
            {...register('downPayment')}
          />
          <span className="conditions-row__gap" aria-hidden="true" />
          {hasDownPayment && (
            <Button variant="outline" className="conditions-row__remove" onClick={() => clear('downPayment')}>
              Quitar
            </Button>
          )}
        </div>
        <div className="form-actions">{actions}</div>
      </section>
    </>
  )
}
