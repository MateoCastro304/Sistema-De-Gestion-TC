import { useState } from 'react'
import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { Input } from '@/shared/components/ui'
import { parseMoney } from '@/shared/lib/money'
import { emptyOutsourced, type ItemFormValues } from '../schemas/item.schema'
import type { Currency } from '../types/quotation'
import { formatAmount } from '../utils/format'
import { ItemListStep, ItemRow } from './ItemRows'
import { ItemSupplierField } from './ItemSupplierField'
import { QuickSupplierModal } from './QuickSupplierModal'

interface ItemOutsourcedStepProps {
  form: UseFormReturn<ItemFormValues>
  currency: Currency
}

/**
 * "Procesos tercerizados" (CU-14.1, paso 9): tratamientos y trabajos de
 * terceros; el costo total es de lote.
 */
export function ItemOutsourcedStep({ form, currency }: ItemOutsourcedStepProps) {
  const { register, control, setValue, getValues, watch, formState } = form
  const errors = formState.errors.outsourcedProcesses
  const rows = useFieldArray({ control, name: 'outsourcedProcesses', keyName: 'key' })
  const values = watch('outsourcedProcesses')
  const [creating, setCreating] = useState(false)
  const symbol = currency === 'USD' ? 'US$' : '$'

  const cost = (text: string | undefined) => {
    const parsed = parseMoney(text ?? '')
    return parsed.ok ? parsed.value : 0
  }

  /** El proveedor nuevo queda en el primer tercerizado sin proveedor. */
  const onCreated = (supplierId: number) => {
    const index = getValues('outsourcedProcesses').findIndex((process) => process.supplierId === null)
    if (index >= 0) setValue(`outsourcedProcesses.${index}.supplierId`, supplierId, { shouldDirty: true })
  }

  return (
    <ItemListStep
      title="Procesos tercerizados"
      intro="Opcionales. Tratamientos térmicos, superficiales y otros trabajos de terceros. El costo total es de lote."
      count={rows.fields.length}
      actions={
        <>
          <button type="button" className="item-add" onClick={() => rows.append(emptyOutsourced())}>
            + Agregar tercerizado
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
            title={`Proceso tercerizado ${index + 1}`}
            subtotal={`Costo de lote: ${formatAmount(currency, cost(values[index]?.totalCost))}`}
            onRemove={() => rows.remove(index)}
          >
            <Input
              label="Nombre"
              required
              placeholder="Ej: Galvanizado"
              autoComplete="off"
              maxLength={100}
              error={rowErrors?.name?.message}
              {...register(`outsourcedProcesses.${index}.name`)}
            />
            <ItemSupplierField
              form={form}
              name={`outsourcedProcesses.${index}.supplierId`}
              type="PROCESS"
              error={rowErrors?.supplierId?.message}
            />
            <Input
              label="Descripción"
              required
              full
              placeholder="Ej: Galvanizado en caliente"
              autoComplete="off"
              maxLength={300}
              error={rowErrors?.description?.message}
              {...register(`outsourcedProcesses.${index}.description`)}
            />
            <Input
              label="Costo total"
              required
              prefix={symbol}
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={rowErrors?.totalCost?.message}
              {...register(`outsourcedProcesses.${index}.totalCost`)}
            />
          </ItemRow>
        )
      })}
      {creating && (
        <QuickSupplierModal type="PROCESS" onClose={() => setCreating(false)} onCreated={(supplier) => onCreated(supplier.id)} />
      )}
    </ItemListStep>
  )
}
