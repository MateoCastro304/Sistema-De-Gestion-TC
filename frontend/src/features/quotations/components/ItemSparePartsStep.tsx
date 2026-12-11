import { useState } from 'react'
import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { Input } from '@/shared/components/ui'
import { emptySparePart, type ItemFormValues } from '../schemas/item.schema'
import type { Currency } from '../types/quotation'
import { formatAmount } from '../utils/format'
import { ItemListStep, ItemRow } from './ItemRows'
import { ItemSupplierField } from './ItemSupplierField'
import { QuickSupplierModal } from './QuickSupplierModal'

interface ItemSparePartsStepProps {
  form: UseFormReturn<ItemFormValues>
  currency: Currency
  /** Costo por unidad de cada repuesto, en el orden de la lista. */
  costs: number[]
}

/** "Repuestos" (CU-14.1, paso 11): cantidad por unidad × precio unitario, costo por unidad. */
export function ItemSparePartsStep({ form, currency, costs }: ItemSparePartsStepProps) {
  const { register, control, setValue, getValues, formState } = form
  const errors = formState.errors.spareParts
  const rows = useFieldArray({ control, name: 'spareParts', keyName: 'key' })
  const [creating, setCreating] = useState(false)
  const symbol = currency === 'USD' ? 'US$' : '$'

  /** El proveedor nuevo queda en el primer repuesto sin proveedor. */
  const onCreated = (supplierId: number) => {
    const index = getValues('spareParts').findIndex((sparePart) => sparePart.supplierId === null)
    if (index >= 0) setValue(`spareParts.${index}.supplierId`, supplierId, { shouldDirty: true })
  }

  return (
    <ItemListStep
      title="Repuestos"
      intro="Opcionales. Cantidad por unidad × precio unitario: es un costo por unidad."
      count={rows.fields.length}
      actions={
        <>
          <button type="button" className="item-add" onClick={() => rows.append(emptySparePart())}>
            + Agregar repuesto
          </button>
          <button type="button" className="item-secondary" onClick={() => setCreating(true)}>
            + Nuevo proveedor
          </button>
        </>
      }
    >
      {rows.fields.map((row, index) => {
        const rowErrors = errors?.[index]
        return (
          <ItemRow
            key={row.key}
            title={`Repuesto ${index + 1}`}
            subtotal={`Por unidad: ${formatAmount(currency, costs[index] ?? 0)}`}
            onRemove={() => rows.remove(index)}
          >
            <Input
              label="Descripción"
              required
              placeholder="Ej: Rodamiento 6205 2RS"
              autoComplete="off"
              maxLength={200}
              error={rowErrors?.description?.message}
              {...register(`spareParts.${index}.description`)}
            />
            <ItemSupplierField form={form} name={`spareParts.${index}.supplierId`} type="REPLACEMENT" error={rowErrors?.supplierId?.message} />
            <Input
              label="Cantidad por unidad"
              required
              suffix="por pieza"
              placeholder="1"
              inputMode="decimal"
              autoComplete="off"
              error={rowErrors?.quantityPerUnit?.message}
              {...register(`spareParts.${index}.quantityPerUnit`)}
            />
            <Input
              label="Precio unitario"
              required
              prefix={symbol}
              suffix="c/u"
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={rowErrors?.unitPrice?.message}
              {...register(`spareParts.${index}.unitPrice`)}
            />
          </ItemRow>
        )
      })}
      {creating && (
        <QuickSupplierModal type="REPLACEMENT" onClose={() => setCreating(false)} onCreated={(supplier) => onCreated(supplier.id)} />
      )}
    </ItemListStep>
  )
}
