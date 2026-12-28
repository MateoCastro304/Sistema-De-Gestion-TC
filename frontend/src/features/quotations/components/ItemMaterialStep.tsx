import { useEffect, useId, useState } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { MaterialFormModal, useMaterials, type Material } from '@/features/catalogs/materials'
import { FieldLabel, Input, Select } from '@/shared/components/ui'
import { normalizeText } from '@/shared/lib/normalizeText'
import type { ItemFormValues } from '../schemas/item.schema'
import type { Currency, MeasureUnit } from '../types/quotation'
import { formatAmount } from '../utils/format'
import { ItemSupplierField } from './ItemSupplierField'

const UNIT_OPTIONS: { value: MeasureUnit; label: string }[] = [
  { value: 'KG', label: 'Kilogramo (kg)' },
  { value: 'M', label: 'Metro (m)' },
]

/** Sugerencias del campo "Material": las que pide el contrato (§3.6, "Cómo lo usa el prototipo"). */
const SUGGESTIONS = 100
/** Tope del contrato (§3.13). */
const MAX_PRESENTATION = 100

const materialText = (material: Pick<Material, 'name' | 'quality'>) => `${material.name} ${material.quality}`

interface ItemMaterialStepProps {
  form: UseFormReturn<ItemFormValues>
  currency: Currency
  /** "Costo de lote del material". */
  materialCost: number
}

/**
 * "Material" (CU-14.1, paso 7): uno solo y obligatorio, elegido del catálogo
 * o registrado en el momento. La unidad la elige el EC y define cómo se cargan
 * la cantidad y el precio (D-62).
 */
export function ItemMaterialStep({ form, currency, materialCost }: ItemMaterialStepProps) {
  const {
    register,
    setValue,
    watch,
    control,
    formState: { errors },
  } = form
  const unitId = useId()
  const [creating, setCreating] = useState(false)
  const material = watch('material')
  const typed = material.materialText.trim()
  const search = useMaterials({ search: typed || undefined, limit: SUGGESTIONS })
  const found = search.data?.items ?? []
  const searchFailed = search.isError && material.materialId === null && typed !== ''
  const perMeter = material.unit === 'M'
  const symbol = currency === 'USD' ? 'US$' : '$'
  const errorOf = errors.material

  /** Escribe en "Material": si coincide con uno del catálogo ("Acero 1045"), queda elegido. */
  const onText = (text: string) => {
    setValue('material.materialText', text, { shouldDirty: true })
    const hit = found.find((m) => normalizeText(materialText(m)) === normalizeText(text.trim()))
    setValue('material.materialId', hit ? hit.id : null, { shouldDirty: true })
  }

  const choose = (chosen: Material) => {
    setValue('material.materialText', materialText(chosen), { shouldDirty: true })
    setValue('material.materialId', chosen.id, { shouldDirty: true })
  }

  // La búsqueda llega después de escribir: si lo escrito coincide con uno, queda elegido.
  const exact =
    material.materialId === null && typed
      ? found.find((m) => normalizeText(materialText(m)) === normalizeText(typed))
      : undefined
  useEffect(() => {
    if (exact) setValue('material.materialId', exact.id, { shouldDirty: true })
  }, [exact, setValue])

  return (
    <>
      <div className="item-section-title">
        <h3>Material</h3>
        <span className="item-section-title__text">
          Obligatorio para una pieza individual. Un ítem lleva un solo material; su costo es de lote.
        </span>
      </div>

      <div className="form-field">
        <FieldLabel htmlFor="item-material" required>
          Material
        </FieldLabel>
        <div className="item-filter-row">
          <input
            id="item-material"
            className="form-field__input"
            autoComplete="off"
            placeholder="Elegí o escribí, por ejemplo: Acero 1045"
            aria-invalid={errorOf?.materialId ? true : undefined}
            value={material.materialText}
            onChange={(event) => onText(event.target.value)}
          />
          <button type="button" className="item-secondary" onClick={() => setCreating(true)}>
            + Registrar nuevo
          </button>
        </div>
        {material.materialId === null && typed && found.length > 0 && (
          <ul className="item-suggestions">
            {found.map((option) => (
              <li key={option.id}>
                <button type="button" className="item-suggestions__option" onClick={() => choose(option)}>
                  {materialText(option)}
                </button>
              </li>
            ))}
          </ul>
        )}
        {errorOf?.materialId ? (
          <span className="form-field__error">{errorOf.materialId.message}</span>
        ) : searchFailed ? (
          <span className="form-field__error" role="alert">
            No se pudieron buscar los materiales. Intentá de nuevo.
          </span>
        ) : (
          <span className="form-field__hint">Se muestra como material y calidad. Si no está en la lista, registralo como nuevo.</span>
        )}
      </div>

      <div className="item-material-grid">
        <Input
          label="Presentación"
          required
          placeholder='Ej: Barra redonda Ø 2"'
          autoComplete="off"
          maxLength={MAX_PRESENTATION}
          hint="Texto libre."
          error={errorOf?.presentation?.message}
          {...register('material.presentation')}
        />
        <div className="form-field">
          <FieldLabel htmlFor={unitId} required>
            Unidad de medida
          </FieldLabel>
          <Controller
            control={control}
            name="material.unit"
            render={({ field }) => (
              <Select
                id={unitId}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errorOf?.unit}
                placeholder="Elegí la unidad"
                options={UNIT_OPTIONS}
              />
            )}
          />
          {errorOf?.unit ? (
            <span className="form-field__error">{errorOf.unit.message}</span>
          ) : (
            <span className="form-field__hint">Define cómo se cargan la cantidad y el precio.</span>
          )}
        </div>
        <Input
          label={perMeter ? 'Precio por metro' : 'Precio por kilogramo'}
          required
          prefix={symbol}
          suffix={perMeter ? 'por metro' : 'por kg'}
          placeholder="0,00"
          inputMode="decimal"
          autoComplete="off"
          error={errorOf?.unitPrice?.message}
          {...register('material.unitPrice')}
        />
        <Input
          label="Cantidad"
          required
          suffix={perMeter ? 'metros' : 'kg'}
          placeholder="0,00"
          inputMode="decimal"
          autoComplete="off"
          hint="Total para el lote (costo de lote)."
          error={errorOf?.quantity?.message}
          {...register('material.quantity')}
        />
        <ItemSupplierField form={form} name="material.supplierId" type="MATERIAL" error={errorOf?.supplierId?.message} showNewLink />
      </div>

      <div className="item-subtotal">Costo de lote del material: {formatAmount(currency, materialCost)}</div>

      <MaterialFormModal
        open={creating}
        onClose={() => setCreating(false)}
        successMessage="Material registrado y seleccionado en el ítem."
        onCreated={choose}
      />
    </>
  )
}
