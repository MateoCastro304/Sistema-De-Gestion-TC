import { Controller, type UseFormReturn } from 'react-hook-form'
import { FieldLabel, Input, Select } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import type { Currency } from '../types/quotation'
import {
  MAX_NOTES_LENGTH,
  PROPOSED_VALIDITY_DAYS,
  type GeneralDataOutput,
  type GeneralDataValues,
} from '../schemas/general-data.schema'
import { CURRENCY_LABEL, CURRENCY_OPTIONS } from '../utils/format'

const VALIDITY_HINT = `Propuesto por parámetro: ${PROPOSED_VALIDITY_DAYS} días hábiles. El vencimiento se calcula al emitir, sin contar sábados ni domingos.`

interface GeneralDataFieldsProps {
  form: UseFormReturn<GeneralDataValues, unknown, GeneralDataOutput>
  /**
   * Al crear se elige la moneda; en un borrador ya está elegida y se muestra
   * como dato, porque no se puede cambiar (RN28).
   */
  fixedCurrency?: Currency
  /** La ayuda del valor del dólar: de dónde salió el valor propuesto. */
  rateHint?: string
  /** La API del dólar no respondió: la ayuda va en rojo, como en el prototipo. */
  rateUnavailable?: boolean
  /** La ayuda del plazo solo tiene sentido con el valor propuesto (al crear). */
  showValidityHint?: boolean
}

/**
 * Moneda, valor del dólar, plazo de validez y observaciones (CU-14, pasos 3
 * a 6). Como en el prototipo: los tres primeros en una fila, el plazo con
 * "días hábiles" dentro del campo y las observaciones a todo el ancho.
 */
export function GeneralDataFields({
  form,
  fixedCurrency,
  rateHint,
  rateUnavailable = false,
  showValidityHint = false,
}: GeneralDataFieldsProps) {
  const {
    register,
    control,
    formState: { errors },
  } = form

  return (
    <div className="general-data-grid">
      {fixedCurrency ? (
        <div className="form-field">
          <span className="form-field__label">Moneda</span>
          {/* Dato fijo (RN28): gris, con el candado, como en el prototipo. */}
          <span className="locked-value">
            <span>{CURRENCY_LABEL[fixedCurrency]}</span>
            <span className="lock-note">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5.5 9V6.5a4.5 4.5 0 0 1 9 0V9M4.5 9h11v8h-11z" />
              </svg>
              No se puede modificar
            </span>
          </span>
        </div>
      ) : (
        <div className="form-field">
          <FieldLabel htmlFor="quotation-currency" required>
            Moneda
          </FieldLabel>
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <Select
                id="quotation-currency"
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.currency}
                placeholder="Elegí la moneda"
                options={CURRENCY_OPTIONS}
              />
            )}
          />
          {errors.currency ? (
            <span className="form-field__error">{errors.currency.message}</span>
          ) : (
            <span className="form-field__hint">Después no se puede cambiar.</span>
          )}
        </div>
      )}

      <div className={cn(rateUnavailable && 'general-data__rate--unavailable')}>
        <Input
          label="Valor del dólar"
          required
          prefix="$"
          placeholder="0,00"
          inputMode="decimal"
          autoComplete="off"
          hint={rateHint}
          error={errors.exchangeRate?.message}
          {...register('exchangeRate')}
        />
      </div>

      <Input
        id="quotation-validity"
        label="Plazo de validez"
        required
        suffix="días hábiles"
        inputMode="numeric"
        autoComplete="off"
        placeholder={String(PROPOSED_VALIDITY_DAYS)}
        hint={showValidityHint ? VALIDITY_HINT : undefined}
        error={errors.validityDays?.message}
        {...register('validityDays')}
      />

      <div className="form-field general-data-grid__full">
        <FieldLabel htmlFor="quotation-notes" optional>
          Observaciones
        </FieldLabel>
        <textarea
          id="quotation-notes"
          className="form-field__textarea"
          rows={3}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="Se imprimen en el documento de cotización."
          aria-invalid={errors.notes ? true : undefined}
          {...register('notes')}
        />
        {errors.notes && <span className="form-field__error">{errors.notes.message}</span>}
      </div>
    </div>
  )
}
