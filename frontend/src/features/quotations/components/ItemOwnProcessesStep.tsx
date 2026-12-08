import { useId, useState } from 'react'
import { Controller, useFieldArray, type UseFormReturn } from 'react-hook-form'
import type { ProcessType } from '@/features/catalogs/process-types'
import { FieldLabel, Input, Select } from '@/shared/components/ui'
import { formatMoney } from '@/shared/lib/money'
import { emptyOwnProcess, type ItemFormValues } from '../schemas/item.schema'
import type { Currency } from '../types/quotation'
import { formatAmount } from '../utils/format'
import { ItemListStep, ItemRow } from './ItemRows'
import { QuickProcessTypeModal } from './QuickProcessTypeModal'
import { useItemProcessTypes } from './useItemCatalogs'

interface ItemOwnProcessesStepProps {
  form: UseFormReturn<ItemFormValues>
  currency: Currency
  /** El valor del dólar del borrador (para el alta rápida de un tipo de proceso). */
  exchangeRate: number
  /** Costo por unidad de cada proceso, en el orden de la lista. */
  costs: number[]
}

/**
 * "Procesos propios" (CU-14.1, paso 8): horas por unidad × costo hora. Al
 * elegir el tipo de proceso se propone su costo hora del catálogo en la moneda
 * de la cotización, y se puede cambiar (escenario 55).
 */
export function ItemOwnProcessesStep({ form, currency, exchangeRate, costs }: ItemOwnProcessesStepProps) {
  const { register, control, setValue, getValues, formState } = form
  const errors = formState.errors.ownProcesses
  const rows = useFieldArray({ control, name: 'ownProcesses', keyName: 'key' })
  const types = useItemProcessTypes()
  const [creating, setCreating] = useState(false)
  const baseId = useId()
  const symbol = currency === 'USD' ? 'US$' : '$'

  const catalogRate = (type: ProcessType) => (currency === 'USD' ? type.hourlyRateUsd : type.hourlyRateArs)
  const options = (types.data?.items ?? [])
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map((type) => ({ value: String(type.id), label: type.name }))

  /** Elige el tipo y propone su costo hora (`setTpRow` del prototipo). */
  const chooseType = (index: number, type: ProcessType) => {
    setValue(`ownProcesses.${index}.processTypeId`, type.id, { shouldDirty: true })
    setValue(`ownProcesses.${index}.hourlyRate`, formatMoney(catalogRate(type)), { shouldDirty: true })
  }

  const onCreated = (type: ProcessType) => {
    const index = getValues('ownProcesses').findIndex((process) => process.processTypeId === null)
    if (index >= 0) chooseType(index, type)
  }

  return (
    <ItemListStep
      title="Procesos propios"
      intro="Opcionales. Horas por unidad × costo hora: es un costo por unidad."
      count={rows.fields.length}
      actions={
        <>
          <button type="button" className="item-add" onClick={() => rows.append(emptyOwnProcess())}>
            + Agregar proceso propio
          </button>
          <button type="button" className="item-secondary" onClick={() => setCreating(true)}>
            + Nuevo tipo de proceso
          </button>
        </>
      }
    >
      {rows.fields.map((row, index) => {
        const rowErrors = errors?.[index]
        const typeId = `${baseId}-${index}`
        return (
          <ItemRow
            key={row.key}
            title={`Proceso propio ${index + 1}`}
            subtotal={`Por unidad: ${formatAmount(currency, costs[index] ?? 0)}`}
            onRemove={() => rows.remove(index)}
          >
            <div className="form-field">
              <FieldLabel htmlFor={typeId} required>
                Tipo de proceso
              </FieldLabel>
              <Controller
                control={control}
                name={`ownProcesses.${index}.processTypeId`}
                render={({ field }) => (
                  <Select
                    id={typeId}
                    name={field.name}
                    ref={field.ref}
                    value={field.value === null ? '' : String(field.value)}
                    onChange={(value) => {
                      const type = types.data?.items.find((t) => t.id === Number(value))
                      if (type) chooseType(index, type)
                    }}
                    onBlur={field.onBlur}
                    invalid={!!rowErrors?.processTypeId}
                    placeholder="Elegí el tipo de proceso"
                    options={options}
                  />
                )}
              />
              {rowErrors?.processTypeId && <span className="form-field__error">{rowErrors.processTypeId.message}</span>}
            </div>
            <Input
              label="Descripción"
              required
              placeholder="Ej: Torneado de caras y centrado"
              autoComplete="off"
              maxLength={300}
              error={rowErrors?.description?.message}
              {...register(`ownProcesses.${index}.description`)}
            />
            <Input
              label="Horas por unidad"
              required
              suffix="h"
              placeholder="0,5"
              inputMode="decimal"
              autoComplete="off"
              error={rowErrors?.hoursPerUnit?.message}
              {...register(`ownProcesses.${index}.hoursPerUnit`)}
            />
            <Input
              label="Costo hora"
              required
              prefix={symbol}
              suffix="por hora"
              placeholder="0,00"
              inputMode="decimal"
              autoComplete="off"
              error={rowErrors?.hourlyRate?.message}
              {...register(`ownProcesses.${index}.hourlyRate`)}
            />
          </ItemRow>
        )
      })}
      {creating && <QuickProcessTypeModal quotationRate={exchangeRate} onClose={() => setCreating(false)} onCreated={onCreated} />}
    </ItemListStep>
  )
}
