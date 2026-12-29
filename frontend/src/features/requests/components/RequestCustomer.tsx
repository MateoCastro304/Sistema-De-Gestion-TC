import { Link } from 'react-router'
import { ValueOrDash } from '@/shared/components/ui'
import { formatCuit } from '@/shared/lib/cuit'
import { formatPhone } from '@/shared/lib/formatPhone'
import type { QuotationRequest } from '../types/request'
import { personFullName } from '../utils/requestDetail'

interface RequestCustomerProps {
  request: QuotationRequest
  /** Solo quien accede a los encargados (ERP) puede abrir la ficha (D-121). */
  canOpenManager: boolean
}

/** Recuadro oscuro "Cliente": el encargado que pidió el trabajo y su fábrica. */
export function RequestCustomer({ request, canOpenManager }: RequestCustomerProps) {
  const { manager, factory } = request
  const contact = [manager.mail, formatPhone(manager.phone)].filter(Boolean).join(' · ')

  return (
    <section className="card card--dark">
      <h2 className="card__title">Cliente</h2>
      <div className="aside-list">
        <div className="field">
          <span className="field__label">Encargado</span>
          <span className="field__value">{personFullName(manager)}</span>
        </div>
        <div className="field">
          <span className="field__label">Contacto</span>
          <span className="field__value">
            <ValueOrDash value={contact} />
          </span>
        </div>
        <div className="field">
          <span className="field__label">Fábrica</span>
          <span className="field__value">
            {factory.legalName} · {factory.code}
          </span>
        </div>
        <div className="field">
          <span className="field__label">Rubro</span>
          <span className="field__value">{factory.categoryName}</span>
        </div>
        <div className="field">
          <span className="field__label">CUIT</span>
          <span className="field__value">{factory.cuit ? formatCuit(factory.cuit) : 'Sin CUIT'}</span>
        </div>
        <div className="field">
          <span className="field__label">Condición de pago</span>
          <span className="field__value">{factory.paymentTerms || 'Sin condición registrada'}</span>
        </div>
        {canOpenManager && (
          <Link className="aside-link" to={`/catalogos/encargados/${manager.factoryId}/${manager.id}`}>
            Ver encargado
          </Link>
        )}
      </div>
    </section>
  )
}
