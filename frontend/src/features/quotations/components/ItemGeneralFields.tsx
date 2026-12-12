import type { UseFormReturn } from 'react-hook-form'
import { Input } from '@/shared/components/ui'
import { parsePositiveInteger, type ItemFormValues } from '../schemas/item.schema'

/** Tope del contrato (§3.13): el campo no deja escribir más. */
const MAX_DESCRIPTION = 300

interface ItemGeneralFieldsProps {
  form: UseFormReturn<ItemFormValues>
  /** En la edición, la cantidad guardada: si cambia, se avisa qué costos no se recalculan. */
  savedQuantity?: number
}

/** "Cantidad y plazo" (CU-14.1, pasos 5 y 6): descripción, cantidad y plazo de entrega del ítem. */
export function ItemGeneralFields({ form, savedQuantity }: ItemGeneralFieldsProps) {
  const {
    register,
    watch,
    formState: { errors },
  } = form
  const [description, prefilled, quantityText] = watch(['description', 'prefilledDescription', 'quantity'])
  const quantity = parsePositiveInteger(quantityText)
  const quantityChanged = savedQuantity !== undefined && quantity !== null && quantity !== savedQuantity

  return (
    <>
      <div className="item-section-title">
        <h3>Cantidad y plazo</h3>
      </div>
      {quantityChanged && (
        <div className="form-notice form-notice--warning" role="alert">
          <p>
            {`Cambiaste la cantidad de ${savedQuantity} a ${quantity}: se recalcularon los costos por unidad, pero no los de lote. Revisá el material, los procesos tercerizados y el insumo de pintura.`}
          </p>
        </div>
      )}
      <div className="item-grid">
        <Input
          label="Descripción del ítem"
          required
          full
          placeholder="Ej: Eje de transmisión Ø 40 × 320 mm"
          autoComplete="off"
          maxLength={MAX_DESCRIPTION}
          hint={prefilled && description === prefilled ? 'Precargada con el nombre de la pieza. La podés cambiar.' : undefined}
          error={errors.description?.message}
          {...register('description')}
        />
        <Input
          label="Cantidad"
          required
          suffix="unidades"
          placeholder="1"
          inputMode="numeric"
          autoComplete="off"
          error={errors.quantity?.message}
          {...register('quantity')}
        />
        <Input
          label="Plazo de entrega"
          required
          suffix="días hábiles"
          placeholder="15"
          inputMode="numeric"
          autoComplete="off"
          error={errors.deliveryDays?.message}
          {...register('deliveryDays')}
        />
      </div>
    </>
  )
}
