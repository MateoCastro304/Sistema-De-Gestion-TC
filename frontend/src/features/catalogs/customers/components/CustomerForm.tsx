import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Input, Select, FieldLabel } from '@/shared/components/ui'
import type { CustomerInput } from '../types/customer'
import {
  customerFormSchema,
  emptyCustomerForm,
  toCustomerInput,
} from '../schemas/customer.schema'
import type { CustomerFormValues } from '../schemas/customer.schema'
import { useActiveFactories } from '../api/customers.queries'
import { FactoryFormModal } from './FactoryFormModal'

interface CustomerFormProps {
  /** Pre-filled values when editing; omit to create a new customer. */
  defaultValues?: CustomerFormValues
  onSubmit: (input: CustomerInput) => void
  onCancel?: () => void
  submitting?: boolean
  submitLabel?: string
  /**
   * When set, the contact belongs to this factory and the factory cannot be
   * changed: the selector is replaced by a read-only field. Used when adding an
   * encargado from inside a factory ("desde la fábrica se agregan los
   * encargados") and when editing, where the factory is immutable (RNF-3).
   */
  lockedFactoryId?: string
  /**
   * id del <form>. Sirve para que un botón de afuera lo envíe con
   * `<Button type="submit" form={formId}>` (el detalle pone Guardar en el
   * panel de arriba, donde estaba Editar, igual que Proveedores).
   */
  formId?: string
  /** Esconde Cancelar/Guardar del pie: el que llama los pone en otro lado. */
  hideActions?: boolean
  /** Título de la tarjeta (en el detalle: "Datos de contacto"). */
  title?: string
  /**
   * Con lockedFactoryId, esconde el campo fijo de la fábrica. El detalle
   * del encargado ya la muestra en su tarjeta oscura.
   */
  hideLockedFactory?: boolean
}

/**
 * Form for creating and editing a customer (EncargadoCliente). The factory is
 * chosen from a selector (read-only catalog here); creating/editing factories
 * happens in the Factories catalog, not from this form.
 */
export function CustomerForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitting = false,
  submitLabel = 'Guardar',
  lockedFactoryId,
  formId,
  hideActions = false,
  title,
  hideLockedFactory = false,
}: CustomerFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: defaultValues ??
      (lockedFactoryId
        ? { ...emptyCustomerForm, factoryId: lockedFactoryId }
        : emptyCustomerForm),
  })

  // Solo las activas: a una fábrica dada de baja no se le agregan encargados.
  const { data: factories = [], isLoading: loadingFactories } = useActiveFactories()
  // "Nueva fábrica" inline: se abre cuando el usuario no encuentra la fábrica
  // que buscaba en el selector.
  const [factoryModalOpen, setFactoryModalOpen] = useState(false)

  const submit = handleSubmit((values) => onSubmit(toCustomerInput(values)))

  return (
    <>
    <form id={formId} className="card" onSubmit={submit} noValidate>
      {title && <h2 className="card__title">{title}</h2>}
      <div className="card__grid card__grid--2">
        <div className="form-field">
          <Input
            label="Nombre"
            required
            placeholder="Ej: Laura"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
        </div>

        <div className="form-field">
          <Input
            label="Apellido"
            optional
            placeholder="Ej: Gómez"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <div className="form-field">
          <Input
            label="Teléfono"
            placeholder="+54 351 555-0000"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <div className="form-field">
          <Input
            label="Email"
            placeholder="contacto@empresa.com"
            error={errors.mail?.message}
            {...register('mail')}
          />
        </div>

        {/* Factory: read-only when fixed by the context (immutable, RNF-3). */}
        {lockedFactoryId ? (
          !hideLockedFactory && (
          <div className="form-field--full">
            <label className="form-field__label" htmlFor="factoryId">
              Fábrica
            </label>
            <input
              id="factoryId"
              className="form-field__input form-field__input--disabled"
              value={
                loadingFactories
                  ? 'Cargando fábrica…'
                  : (factories.find((f) => f.id === lockedFactoryId)?.name ??
                    'Fábrica')
              }
              readOnly
              disabled
            />
          </div>
          )
        ) : (
          <div className="form-field--full">
            <FieldLabel htmlFor="factoryId" required>
              Fábrica
            </FieldLabel>
            <Controller
              control={control}
              name="factoryId"
              render={({ field }) => (
                // Select propio: onChange recibe el valor, y Controller lo
                // acepta así. field.ref deja que react-hook-form enfoque el
                // campo cuando la validación falla.
                <Select
                  id="factoryId"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.factoryId}
                  disabled={loadingFactories}
                  placeholder={loadingFactories ? 'Cargando fábricas…' : 'Seleccioná una fábrica'}
                  options={factories.map((factory) => ({ value: factory.id, label: factory.name }))}
                />
              )}
            />
            {errors.factoryId && (
              <span className="form-field__error">
                {errors.factoryId.message}
              </span>
            )}
            <button
              type="button"
              className="table__add-link"
              onClick={() => setFactoryModalOpen(true)}
            >
              + Registrar nueva fábrica
            </button>
          </div>
        )}
      </div>

      {!hideActions && (
        <div className="form-actions">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={submitting}>
              Cancelar
            </Button>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Guardando…' : submitLabel}
          </Button>
        </div>
      )}
    </form>

      <FactoryFormModal
        open={factoryModalOpen}
        onClose={() => setFactoryModalOpen(false)}
        onCreated={(factory) =>
          setValue('factoryId', factory.id, { shouldValidate: true })
        }
      />
    </>
  )
}
