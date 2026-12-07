import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Button, Input } from '@/shared/components/ui'
import { MAX_CONDITIONS_TEXT, type CommercialConditionsValues } from '../schemas/commercial-conditions.schema'
import { partReference } from '../utils/format'
import { priceLine, type ItemPrice } from '../utils/pricing'

interface ItemDiscountRowProps {
  form: UseFormReturn<CommercialConditionsValues>
  /** Posición del ítem en `items` del formulario. */
  index: number
  price: ItemPrice
  amount: (value: number) => string
}

/**
 * El descuento propio de un ítem (RN26): porcentaje y motivo, "Quitar" si
 * tiene algo cargado y, debajo, cómo queda su precio. Todos los ítems de la
 * cotización son de primer nivel (decisión del desarrollador, duda 3).
 */
export function ItemDiscountRow({ form, index, price, amount }: ItemDiscountRowProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form
  const { item } = price
  const [percentage, reason] = useWatch({ control, name: [`items.${index}.percentage`, `items.${index}.reason`] })
  const hasDiscount = percentage.trim() !== '' || reason.trim() !== ''
  const itemErrors = errors.items?.[index]

  const remove = () => {
    const options = { shouldDirty: true, shouldValidate: form.formState.isSubmitted }
    setValue(`items.${index}.percentage`, '', options)
    setValue(`items.${index}.reason`, '', options)
  }

  // Recuadro con borde, y pieza, cantidad y costo a la derecha del título (prototipo 3.2).
  return (
    <div className="conditions-item">
      <div className="conditions-item__head">
        <span className="conditions-item__title">
          Ítem {item.position} · {item.description}
        </span>
        <span className="conditions-item__meta">
          {partReference(item)} · {item.quantity} u. · costo total {amount(price.cost)}
        </span>
      </div>
      <div className="conditions-row">
        <Input
          label="Porcentaje"
          inputMode="decimal"
          placeholder="0"
          suffix="%"
          error={itemErrors?.percentage?.message}
          {...register(`items.${index}.percentage`)}
        />
        <Input
          label="Motivo"
          placeholder="Ej: volumen"
          maxLength={MAX_CONDITIONS_TEXT}
          error={itemErrors?.reason?.message}
          {...register(`items.${index}.reason`)}
        />
        {hasDiscount && (
          <Button variant="outline" className="conditions-row__remove" onClick={remove}>
            Quitar
          </Button>
        )}
      </div>
      <span className="conditions-item__line">{priceLine(price, amount)}</span>
    </div>
  )
}
