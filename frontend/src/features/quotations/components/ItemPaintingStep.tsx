import type { UseFormReturn } from 'react-hook-form'
import { Input, TrashButton } from '@/shared/components/ui'
import { emptyPainting, type ItemFormValues } from '../schemas/item.schema'
import type { Currency } from '../types/quotation'
import { ItemSupplierField } from './ItemSupplierField'

interface ItemPaintingStepProps {
  form: UseFormReturn<ItemFormValues>
  currency: Currency
}

/**
 * "Pintura" (CU-14.1, paso 10): opcional. El insumo (litros × precio por
 * litro) es costo de lote; el pintado (horas × precio hora), por unidad.
 */
export function ItemPaintingStep({ form, currency }: ItemPaintingStepProps) {
  const { register, setValue, watch, formState } = form
  const painting = watch('painting')
  const errors = formState.errors.painting
  const symbol = currency === 'USD' ? 'US$' : '$'

  return (
    <>
      <div className="item-section-title">
        <h3>Pintura</h3>
        <span className="item-section-title__text">
          Opcional. El insumo (litros × precio por litro) es costo de lote; el pintado (horas × precio hora) es costo por
          unidad.
        </span>
      </div>
      {painting ? (
        <div className="item-painting">
          <div className="item-painting__head">
            <span className="item-painting__title">Pintura</span>
            {/* Como el prototipo: dice "Quitar" y se anuncia "Quitar pintura". */}
            <TrashButton label="Quitar pintura" onClick={() => setValue('painting', null, { shouldDirty: true })}>
              Quitar
            </TrashButton>
          </div>
          <div className="item-grid">
            <Input
              label="Tipo de pintura"
              required
              placeholder="Ej: Epoxi gris RAL 7035"
              autoComplete="off"
              maxLength={100}
              error={errors?.paintType?.message}
              {...register('painting.paintType')}
            />
            <ItemSupplierField form={form} name="painting.supplierId" type="PAINT" error={errors?.supplierId?.message} showNewLink />
            <Input
              label="Litros"
              required
              suffix="L para el lote"
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={errors?.liters?.message}
              {...register('painting.liters')}
            />
            <Input
              label="Precio por litro"
              required
              prefix={symbol}
              suffix="por litro"
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={errors?.pricePerLiter?.message}
              {...register('painting.pricePerLiter')}
            />
            <Input
              label="Horas por unidad"
              required
              suffix="h"
              placeholder="0,5"
              inputMode="decimal"
              autoComplete="off"
              error={errors?.hoursPerUnit?.message}
              {...register('painting.hoursPerUnit')}
            />
            <Input
              label="Precio hora"
              required
              prefix={symbol}
              suffix="por hora"
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={errors?.hourlyRate?.message}
              {...register('painting.hourlyRate')}
            />
          </div>
        </div>
      ) : (
        <div className="item-list-actions">
          <span className="item-muted">El ítem no lleva pintura.</span>
          <button type="button" className="item-add" onClick={() => setValue('painting', emptyPainting(), { shouldDirty: true })}>
            + Agregar pintura
          </button>
        </div>
      )}
    </>
  )
}
