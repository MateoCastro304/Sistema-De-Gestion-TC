import { useId, useState } from 'react'
import { Controller, type FieldPath, type UseFormReturn } from 'react-hook-form'
import type { SupplierType } from '@/features/catalogs/suppliers'
import { FieldLabel, Select } from '@/shared/components/ui'
import type { ItemFormValues } from '../schemas/item.schema'
import { QuickSupplierModal } from './QuickSupplierModal'
import { useSupplierOptions } from './useItemCatalogs'

interface ItemSupplierFieldProps {
  form: UseFormReturn<ItemFormValues>
  /** Dónde guarda el proveedor: `material.supplierId`, `outsourcedProcesses.0.supplierId`. */
  name: FieldPath<ItemFormValues>
  type: SupplierType
  error?: string
  /** "+ Nuevo proveedor" debajo del campo (material y pintura; en las filas va abajo de la lista). */
  showNewLink?: boolean
}

/** "Proveedor" de un componente del ítem: solo los del tipo que corresponde (§3.13). */
export function ItemSupplierField({ form, name, type, error, showNewLink = false }: ItemSupplierFieldProps) {
  const id = useId()
  const options = useSupplierOptions(type)
  const [creating, setCreating] = useState(false)

  return (
    <div className="form-field">
      <FieldLabel htmlFor={id} required>
        Proveedor
      </FieldLabel>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Select
            id={id}
            name={field.name}
            ref={field.ref}
            value={typeof field.value === 'number' ? String(field.value) : ''}
            onChange={(value) => field.onChange(Number(value))}
            onBlur={field.onBlur}
            invalid={!!error}
            placeholder="Elegí el proveedor"
            options={options}
          />
        )}
      />
      {error && <span className="form-field__error">{error}</span>}
      {showNewLink && (
        <span className="item-field-link">
          <button type="button" onClick={() => setCreating(true)}>
            + Nuevo proveedor
          </button>
        </span>
      )}
      {creating && (
        <QuickSupplierModal
          type={type}
          onClose={() => setCreating(false)}
          onCreated={(supplier) => form.setValue(name, supplier.id, { shouldDirty: true })}
        />
      )}
    </div>
  )
}
