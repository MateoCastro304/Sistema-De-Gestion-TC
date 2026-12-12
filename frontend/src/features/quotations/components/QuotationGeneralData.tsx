import { Button } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import {
  CURRENCY_LABEL,
  formatAmount,
  formatDateFromIso,
  formatWeekdayDate,
  fullName,
  QUOTATION_STATUS,
} from '../utils/format'

interface QuotationGeneralDataProps {
  quotation: Quotation
  /** Solo en un borrador: abre "Datos generales" para modificarlos. */
  onEdit?: () => void
}

/** Los datos generales de la cotización, en solo lectura (prototipo, carga del borrador). */
export function QuotationGeneralData({ quotation, onEdit }: QuotationGeneralDataProps) {
  const fields = [
    { label: 'Moneda', value: CURRENCY_LABEL[quotation.currency] },
    { label: 'Valor del dólar', value: formatAmount('ARS', quotation.exchangeRate) },
    { label: 'Plazo de validez', value: `${quotation.validityDays} días hábiles` },
    { label: 'Responsable', value: fullName(quotation.responsible) },
    { label: 'Creada', value: formatDateFromIso(quotation.createdAt) },
    { label: 'Estado', value: QUOTATION_STATUS[quotation.status].label },
    {
      label: 'Fecha de cotización',
      value: quotation.quotedAt ? formatWeekdayDate(quotation.quotedAt) : 'Se registra al emitir',
      muted: !quotation.quotedAt,
    },
    {
      label: 'Vencimiento de la oferta',
      value: quotation.expiresAt ? formatWeekdayDate(quotation.expiresAt) : 'Se calcula al emitir',
      muted: !quotation.expiresAt,
    },
  ]

  return (
    <section className="card">
      <div className="quotation-card__head">
        <h2 className="card__title">Datos generales</h2>
        {onEdit && (
          <Button variant="secondary" className="quotation-card__action" onClick={onEdit}>
            Editar datos generales
          </Button>
        )}
      </div>
      <div className="card__grid card__grid--3">
        {fields.map((field) => (
          <div key={field.label} className="field">
            <span className="field__label">{field.label}</span>
            <span className={field.muted ? 'field__value field__value--muted' : 'field__value'}>{field.value}</span>
          </div>
        ))}
        <div className="field card__full">
          <span className="field__label">Observaciones</span>
          {quotation.notes ? (
            <p className="field__value field__value--text">{quotation.notes}</p>
          ) : (
            <p className="field__value field__value--text field__value--muted">Sin observaciones.</p>
          )}
        </div>
      </div>
    </section>
  )
}
