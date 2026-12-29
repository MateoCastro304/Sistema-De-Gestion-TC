import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { FieldLabel, Input } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { useUploadPurchaseOrderDocument } from '../api/quotations.queries'
import { MAX_PURCHASE_ORDER_NUMBER, type PurchaseOrderValues } from '../schemas/purchase-order.schema'
import type { PurchaseOrderType, Quotation } from '../types/quotation'
import { documentIcon, formatSize } from '../utils/documents'
import { documentUploadMessage } from '../utils/errorMessages'
import { formatDate } from '../utils/format'
import { informalReference, issuedOn } from '../utils/purchaseOrder'

interface PurchaseOrderFieldsProps {
  form: UseFormReturn<PurchaseOrderValues>
  quotation: Quotation
  today: string
}

const TYPES: { value: PurchaseOrderType; label: string }[] = [
  { value: 'FORMAL', label: 'Formal' },
  { value: 'INFORMAL', label: 'Informal' },
]

/**
 * La tarjeta "Orden de compra" (CU-23, pasos 3 y 4): el tipo, el número (solo
 * la formal), la fecha y el documento. El documento se sube apenas se elige,
 * así un formato o un tamaño no admitidos se avisan en el campo y los demás
 * datos quedan como estaban.
 */
export function PurchaseOrderFields({ form, quotation, today }: PurchaseOrderFieldsProps) {
  const { register, setValue, clearErrors, formState } = form
  const { errors } = formState
  const type = useWatch({ control: form.control, name: 'type' })
  const document = useWatch({ control: form.control, name: 'document' })
  const upload = useUploadPurchaseOrderDocument(quotation.id)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const formal = type === 'FORMAL'
  const issued = issuedOn(quotation)

  const chooseType = (value: PurchaseOrderType) => setValue('type', value, { shouldDirty: true })

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Se vacía para poder volver a elegir el mismo archivo después de un error.
    event.target.value = ''
    if (!file) return
    setUploadError(null)
    upload.mutate(file, {
      onSuccess: (uploaded) => {
        setValue('document', uploaded, { shouldDirty: true })
        clearErrors('document')
      },
      onError: (error) => setUploadError(documentUploadMessage(file.name, error)),
    })
  }

  const removeDocument = () => setValue('document', null, { shouldDirty: true })
  const documentError = uploadError ?? errors.document?.message

  return (
    <section className="card">
      <h2 className="card__title">Orden de compra</h2>
      <p className="card__subtitle">
        Con la orden de compra el cliente aprueba la cotización, total o parcialmente. Cada ítem adjudicado pasa a
        producción con su orden de trabajo.
      </p>
      <span className="segmented" role="group" aria-label="Tipo de orden de compra">
        {TYPES.map((option) => (
          <button
            key={option.value}
            type="button"
            className={cn('segmented__option', type === option.value && 'segmented__option--on')}
            aria-pressed={type === option.value}
            onClick={() => chooseType(option.value)}
          >
            {option.label}
          </button>
        ))}
      </span>
      {!formal && (
        <p className="form-notice">
          Para aprobaciones sin orden formal (por ejemplo, un mensaje de WhatsApp). Se registra con la referencia
          interna <strong>{informalReference(quotation)}</strong>.
        </p>
      )}
      <div className="card__grid card__grid--2">
        {formal && (
          <Input
            key="number"
            label="N.º de orden de compra"
            required
            placeholder="Ej: OC-2026-131"
            maxLength={MAX_PURCHASE_ORDER_NUMBER}
            error={errors.number?.message}
            {...register('number')}
          />
        )}
        <Input
          label="Fecha de la orden"
          type="date"
          required
          min={issued}
          max={today}
          hint={`Entre el ${formatDate(issued)} (emisión de la cotización) y hoy.`}
          error={errors.date?.message}
          {...register('date')}
        />
        <div className={cn('form-field card__full', documentError && 'form-field--error')}>
          <FieldLabel as="span" required={formal} optional={!formal}>
            Documento de la orden
          </FieldLabel>
          {document ? (
            <div className="request-docs__item">
              <span className="request-docs__icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={documentIcon(document)} />
                </svg>
              </span>
              <span className="request-docs__file">
                <span className="request-docs__name">{document.fileName}</span>
                <span className="request-docs__meta">
                  {document.extension.toUpperCase()} · {formatSize(document.sizeBytes)}
                </span>
              </span>
              <button type="button" className="link-btn" onClick={removeDocument}>
                Quitar
              </button>
            </div>
          ) : (
            <>
              <label className="btn btn--secondary oc-file">
                <input
                  type="file"
                  className="oc-file__input"
                  accept=".pdf,.xlsx,.jpg,.jpeg,.png"
                  disabled={upload.isPending}
                  onChange={chooseFile}
                />
                Adjuntar documento
              </label>
              <span className="form-field__hint">PDF, XLSX, JPG o PNG · hasta 50 MB.</span>
            </>
          )}
          {documentError && <span className="form-field__error">{documentError}</span>}
        </div>
      </div>
    </section>
  )
}
