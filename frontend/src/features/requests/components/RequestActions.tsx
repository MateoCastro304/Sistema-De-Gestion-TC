import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/components/ui'
import type { QuotationRequest } from '../types/request'
import { DismissRequestModal } from './DismissRequestModal'
import { isOpen } from '../utils/requestDetail'

interface RequestActionsProps {
  request: QuotationRequest
  /** Cotiza y desestima (EC). */
  canQuote: boolean
}

/**
 * Las acciones del encabezado, solo para quien cotiza (contrato §3.11, "Acciones
 * según el rol y el estado"). Una solicitud concretada o desestimada no tiene
 * ninguna. "Modificar" (CU-68) no se muestra hasta que exista (DTC-318).
 * "Desestimar" abre la desestimación (CU-62).
 */
export function RequestActions({ request, canQuote }: RequestActionsProps) {
  const navigate = useNavigate()
  const [dismissing, setDismissing] = useState(false)
  if (!isOpen(request.status) || !canQuote) return null

  return (
    <div className="detail-header__actions">
      <Button variant="secondary" onClick={() => setDismissing(true)}>
        Desestimar
      </Button>
      <Button onClick={() => void navigate(`/cotizar/${request.id}`)}>
        {request.quotations.length > 0 ? 'Nueva cotización' : 'Cotizar'}
      </Button>
      {/* Se monta en cada apertura: el motivo y el bloqueo arrancan de cero. */}
      {dismissing && <DismissRequestModal request={request} onClose={() => setDismissing(false)} />}
    </div>
  )
}
