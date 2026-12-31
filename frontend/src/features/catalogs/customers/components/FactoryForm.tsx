import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CategoryFormModal } from '@/features/catalogs/categories'
import { Button, Input, Select, FieldLabel } from '@/shared/components/ui'
import { emptyFactoryForm, factoryFormSchema } from '../schemas/factory.schema'
import type { FactoryFormValues } from '../schemas/factory.schema'
import type { FactoryFieldError } from '../utils/errorMessages'
import { useCategories } from '../api/customers.queries'

/** Lo que el formulario le da a quien lo usa para marcar en sus campos lo que rechazó la API. */
export interface FactoryFormControls {
  setFieldErrors: (errors: FactoryFieldError[]) => void
}

interface FactoryFormProps {
  /** Valores al modificar; sin ellos es un alta. */
  defaultValues?: FactoryFormValues
  /** Con los valores ya validados. Los errores de la API se marcan con `controls.setFieldErrors`. */
  onSubmit: (values: FactoryFormValues, controls: FactoryFormControls) => void
  onCancel?: () => void
  submitting?: boolean
  submitLabel?: string
  /**
   * id del <form>. Sirve para que un botón de afuera lo envíe con
   * `<Button type="submit" form={formId}>` (el detalle pone Guardar en el
   * panel de arriba, donde estaba Editar, igual que Proveedores).
   */
  formId?: string
  /** Esconde Cancelar/Guardar del pie: el que llama los pone en otro lado. */
  hideActions?: boolean
  /** Al modificar, el código se muestra bloqueado: no se puede cambiar (RN01). */
  lockCode?: boolean
  /** Título de la tarjeta (en el detalle: "Datos de la fábrica"). */
  title?: string
}

/**
 * Formulario de alta y modificación de una fábrica (CU-58/59), con los campos
 * y textos del prototipo. En el alta, un rubro que falta se registra sin salir
 * del formulario, con la ventana de la feature de rubros, y queda elegido (DTC-318).
 */
export function FactoryForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitting = false,
  submitLabel = 'Guardar',
  formId,
  hideActions = false,
  lockCode = false,
  title,
}: FactoryFormProps) {
  const isNew = defaultValues === undefined
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const { data: categories = [], isLoading: loadingCategories } = useCategories()

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FactoryFormValues>({
    resolver: zodResolver(factoryFormSchema),
    defaultValues: defaultValues ?? emptyFactoryForm,
  })

  const controls: FactoryFormControls = {
    setFieldErrors: (fieldErrors) =>
      fieldErrors.forEach(({ field, message }) => setError(field, { message }, { shouldFocus: true })),
  }

  const submit = handleSubmit((values) => onSubmit(values, controls))

  return (
    <>
      <form id={formId} className="card" onSubmit={submit} noValidate>
        {title && <h2 className="card__title">{title}</h2>}
        <div className="card__grid card__grid--3">
          <div className="form-field--full">
            <Input
              label="Nombre"
              required
              placeholder="Ej: EDASA"
              error={errors.name?.message}
              {...register('name')}
            />
          </div>

          <div className="form-field">
            {lockCode ? (
              // readOnly y no disabled: un campo deshabilitado puede salir como undefined del formulario.
              <Input label="Código" readOnly hint="No se puede modificar" {...register('code')} />
            ) : (
              <Controller
                control={control}
                name="code"
                render={({ field }) => (
                  // Se ve en mayúsculas mientras se escribe, como se guarda.
                  <Input
                    label="Código"
                    required
                    placeholder="Ej: EDA"
                    hint="Exactamente 3 caracteres: letras, números o ambos. Es único y no se puede cambiar."
                    error={errors.code?.message}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                    onBlur={field.onBlur}
                  />
                )}
              />
            )}
          </div>

          <div className="form-field">
            <Input
              label="CUIT"
              optional
              placeholder="XX-XXXXXXXX-X"
              maxLength={13}
              error={errors.cuit?.message}
              {...register('cuit')}
            />
          </div>

          <div className="form-field">
            <FieldLabel htmlFor="factory-category" required>
              Rubro
            </FieldLabel>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                // Select propio: onChange recibe el valor, y Controller lo
                // acepta así. field.ref deja que react-hook-form enfoque el
                // campo cuando la validación falla.
                <Select
                  id="factory-category"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.categoryId}
                  disabled={loadingCategories}
                  placeholder={loadingCategories ? 'Cargando rubros…' : 'Elegí el rubro'}
                  options={categories.map((category) => ({ value: category.id, label: category.name }))}
                />
              )}
            />
            {errors.categoryId && (
              <span className="form-field__error">
                {errors.categoryId.message}
              </span>
            )}
            {!loadingCategories && categories.length === 0 && (
              <span className="form-field__hint">
                No hay rubros disponibles. Se cargan desde la sección Rubros.
              </span>
            )}
            {isNew && (
              <button type="button" className="table__add-link" onClick={() => setCategoryModalOpen(true)}>
                + Registrar nuevo rubro
              </button>
            )}
          </div>

          <div className="form-field--full">
            <Input
              label="Dirección"
              optional
              placeholder="Calle, número, ciudad"
              error={errors.address?.message}
              {...register('address')}
            />
          </div>

          <div className="form-field--full">
            <Input
              label="Condición de pago"
              optional
              placeholder="Ej: 30 días fecha factura"
              hint="Se sugiere al cargar las condiciones comerciales de sus cotizaciones."
              error={errors.paymentTerms?.message}
              {...register('paymentTerms')}
            />
          </div>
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

      {/* Fuera del <form>: el envío del rubro no tiene que enviar también la fábrica. */}
      {isNew && (
        <CategoryFormModal
          open={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
          category={null}
          onSaved={(category) => setValue('categoryId', String(category.id), { shouldValidate: true })}
        />
      )}
    </>
  )
}
