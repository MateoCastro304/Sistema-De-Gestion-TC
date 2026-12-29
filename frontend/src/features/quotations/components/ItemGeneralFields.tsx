import type { UseFormReturn } from 'react-hook-form'
import { Input } from '@/shared/components/ui'
import { parsePositiveInteger, type ItemFormValues } from '../schemas/item.schema'

/** Tope del contrato (§3.13): el campo no deja escribir más. */
const MAX_DESCRIPTION = 300

interface ItemGeneralFieldsProps {
  form: UseFormReturn<ItemFormValues>
  /** En la edición, la cantidad guardada: si cambia, se avisa qué costos no se recalculan. */
  savedQuantity?: number
  /**
   * Si es un componente (CU-14.2): la cantidad que multiplica su cantidad
   * por conjunto (la del conjunto, o la efectiva del componente que lo contiene).
   */
  component?: { baseQuantity: number }
}

/** "Cantidad efectiva: 2 × 3 = 6 unidades. …" o, sin cantidad por conjunto válida, cómo se calcula (prototipo, `efTxt`). */
function effectiveText(perAssembly: number | null, base: number): string {
  const rest = 'No lleva plazo: es el del conjunto.'
  return perAssembly !== null
    ? `Cantidad efectiva: ${perAssembly} × ${base} = ${perAssembly * base} unidades. ${rest}`
    : `La cantidad efectiva la calcula el sistema: cantidad por conjunto × ${base}. ${rest}`
}

/**
 * "Cantidad y plazo" (CU-14.1, pasos 5 y 6): descripción, cantidad y plazo de
 * entrega del ítem. En un componente, "Cantidad por conjunto": descripción y
 * cantidad por conjunto, sin plazo (CU-14.2).
 */
export function ItemGeneralFields({ form, savedQuantity, component }: ItemGeneralFieldsProps) {
  const {
    register,
    watch,
    formState: { errors },
  } = form
  const [description, prefilled, quantityText, perAssemblyText] = watch([
    'description',
    'prefilledDescription',
    'quantity',
    'quantityPerAssembly',
  ])
  const quantity = parsePositiveInteger(quantityText)
  const quantityChanged = savedQuantity !== undefined && quantity !== null && quantity !== savedQuantity
  const prefilledHint = prefilled && description === prefilled ? 'Precargada con el nombre de la pieza. La podés cambiar.' : undefined

  if (component) {
    return (
      <>
        <div className="item-section-title">
          <h3>Cantidad por conjunto</h3>
        </div>
        <div className="item-grid">
          <Input
            label="Descripción del componente"
            required
            full
            placeholder="Ej: Eje de reductor"
            autoComplete="off"
            maxLength={MAX_DESCRIPTION}
            hint={prefilledHint}
            error={errors.description?.message}
            {...register('description')}
          />
          <Input
            label="Cantidad por conjunto"
            required
            suffix="por conjunto"
            placeholder="1"
            inputMode="numeric"
            autoComplete="off"
            hint={effectiveText(parsePositiveInteger(perAssemblyText), component.baseQuantity)}
            error={errors.quantityPerAssembly?.message}
            {...register('quantityPerAssembly')}
          />
        </div>
      </>
    )
  }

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
          hint={prefilledHint}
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
