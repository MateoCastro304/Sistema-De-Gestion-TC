import { useId, useState } from 'react'
import { isApiError } from '@/shared/api/ApiError'
import { Button, FieldLabel, Modal } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { useGenerateReport } from '../api/quotations.queries'
import type { Quotation, Report, ReportComponents, ReportDiscounts } from '../types/quotation'
import { quotationErrorMessage } from '../utils/errorMessages'
import {
  COMPONENT_OPTIONS,
  DISCOUNT_OPTIONS,
  hasComponents,
  INCLUDED_UNAVAILABLE,
  REPORT_MESSAGES,
  type ReportOption,
} from '../utils/report'

interface ReportModalProps {
  quotation: Pick<Quotation, 'id' | 'code' | 'items'>
  onClose: () => void
  /** El documento ya está generado: se cierra el formulario y se muestra el PDF. */
  onGenerated: (report: Report) => void
}

/**
 * El formulario "Generar documento" (CU-20, prototipo `modalInforme`): el nivel de
 * detalle de los componentes (solo si la cotización los tiene) y de los
 * descuentos. La elección no se conserva: cada vez que se abre vuelve en blanco.
 * "Incluidos" no se ofrece con componentes con precio (escenario 9).
 */
export function ReportModal({ quotation, onClose, onGenerated }: ReportModalProps) {
  const generate = useGenerateReport(quotation.id)
  const withComponents = hasComponents(quotation)
  const [components, setComponents] = useState<ReportComponents | null>(null)
  const [discounts, setDiscounts] = useState<ReportDiscounts | null>(null)
  const [errors, setErrors] = useState<{ components?: string; discounts?: string }>({})
  const [failure, setFailure] = useState<string | null>(null)

  const chooseComponents = (value: ReportComponents) => {
    setComponents(value)
    // "Incluidos" ya no es válido con componentes con precio: hay que volver a elegir.
    if (value === 'WITH_PRICE' && discounts === 'INCLUDED') setDiscounts(null)
    setErrors((current) => ({ ...current, components: undefined }))
  }

  const chooseDiscounts = (value: ReportDiscounts) => {
    setDiscounts(value)
    setErrors((current) => ({ ...current, discounts: undefined }))
  }

  const submit = () => {
    const found: typeof errors = {}
    if (withComponents && !components) found.components = REPORT_MESSAGES.componentsMissing
    if (!discounts) found.discounts = REPORT_MESSAGES.discountsMissing
    setErrors(found)
    setFailure(null)
    if (found.components || found.discounts || !discounts) return

    generate.mutate(
      { components: withComponents ? (components ?? 'NONE') : undefined, discounts },
      {
        onSuccess: onGenerated,
        onError: (error) => {
          const detail = isApiError(error) ? error.details?.find((item) => item.field === 'discounts' || item.field === 'components') : null
          if (detail) {
            setErrors({ [detail.field]: detail.message })
            return
          }
          setFailure(quotationErrorMessage(error, 'No se pudo generar el PDF del documento. Intentá de nuevo.'))
        },
      },
    )
  }

  return (
    <Modal
      open
      size="md"
      onClose={onClose}
      title="Generar documento"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={generate.isPending}>
            Generar PDF
          </Button>
        </>
      }
    >
      <p>
        Elegí el nivel de detalle del documento de <strong>{quotation.code}</strong>. El documento nunca muestra costos
        internos: material, horas, costo hora, tercerizados ni proveedores.
      </p>
      <div className="report-form">
        {withComponents && (
          <ReportOptionGroup
            label="Componentes de conjuntos y reparaciones"
            name="components"
            options={COMPONENT_OPTIONS}
            value={components}
            onChange={chooseComponents}
            error={errors.components}
          />
        )}
        <ReportOptionGroup
          label="Descuentos"
          name="discounts"
          options={DISCOUNT_OPTIONS}
          value={discounts}
          onChange={chooseDiscounts}
          error={errors.discounts}
          unavailable={components === 'WITH_PRICE' ? { INCLUDED: INCLUDED_UNAVAILABLE } : {}}
        />
      </div>
      {failure && (
        <p className="form-field__error" role="alert">
          {failure}
        </p>
      )}
    </Modal>
  )
}

interface ReportOptionGroupProps<T extends string> {
  label: string
  name: string
  options: ReportOption<T>[]
  value: T | null
  onChange: (value: T) => void
  error?: string
  /** Opciones que no se pueden elegir ahora, con el motivo en lugar de la ayuda. */
  unavailable?: Partial<Record<T, string>>
}

/** Un grupo de opciones obligatorias, cada una con su ayuda: radios nativos con el aspecto de tarjetas. */
function ReportOptionGroup<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
  error,
  unavailable = {},
}: ReportOptionGroupProps<T>) {
  const labelId = useId()
  return (
    <div className="report-group">
      <FieldLabel as="span" id={labelId} required>
        {label}
      </FieldLabel>
      <div className="report-options" role="radiogroup" aria-labelledby={labelId}>
        {options.map((option) => {
          const reason = unavailable[option.value]
          const checked = value === option.value
          return (
            <label
              key={option.value}
              className={cn('report-option', checked && 'report-option--selected', reason && 'report-option--disabled')}
            >
              <input
                type="radio"
                className="report-option__input"
                name={name}
                checked={checked}
                disabled={Boolean(reason)}
                onChange={() => onChange(option.value)}
              />
              <span className="report-option__text">
                <span className="report-option__title">{option.label}</span>
                <span className="report-option__help">{reason ?? option.help}</span>
              </span>
            </label>
          )
        })}
      </div>
      {error && <span className="form-field__error">{error}</span>}
    </div>
  )
}
