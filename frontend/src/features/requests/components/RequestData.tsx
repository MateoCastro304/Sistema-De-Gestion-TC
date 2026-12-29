import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { REQUEST_STATUS_LABEL } from '../types/quotation-request'
import type { QuotationRequest } from '../types/request'
import { formatDay } from '../utils/dates'
import { personFullName } from '../utils/requestDetail'

/** Tarjeta "Datos de la solicitud". */
export function RequestData({ request }: { request: QuotationRequest }) {
  return (
    <section className="card">
      <h2 className="card__title">Datos de la solicitud</h2>
      <div className="card__grid card__grid--2">
        <DataField label="Número">{request.code}</DataField>
        <DataField label="Estado">{REQUEST_STATUS_LABEL[request.status]}</DataField>
        <DataField label="Fecha de solicitud">{formatDay(request.requestDate)}</DataField>
        <DataField label="N.º de pedido del cliente" muted={!request.customerReference}>
          {request.customerReference || 'Sin número'}
        </DataField>
        <DataField label="Encargado de cotización asignado" full>
          {personFullName(request.assignee)}
        </DataField>
        <DataField label="Descripción del trabajo solicitado" full>
          {request.description}
        </DataField>
      </div>
    </section>
  )
}

interface DataFieldProps {
  label: string
  children: ReactNode
  /** El dato falta y se muestra su aviso, en gris. */
  muted?: boolean
  /** Ocupa las dos columnas. */
  full?: boolean
}

function DataField({ label, children, muted = false, full = false }: DataFieldProps) {
  return (
    <div className={cn('field', full && 'request-section__full')}>
      <span className="field__label">{label}</span>
      <span className={cn('field__value', muted && 'field__value--muted')}>{children}</span>
    </div>
  )
}
