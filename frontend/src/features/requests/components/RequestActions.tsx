import { useNavigate } from 'react-router'
import { Badge, Button } from '@/shared/components/ui'
import type { QuotationRequest } from '../types/request'
import { isOpen } from '../utils/requestDetail'

interface RequestActionsProps {
  request: QuotationRequest
  /** Cotiza y desestima (EC). */
  canQuote: boolean
  /** Modifica la solicitud (ERP). */
  canModify: boolean
}

/**
 * Las acciones del encabezado, según el rol (contrato §3.11, "Acciones según el
 * rol y el estado"). Una solicitud concretada o desestimada no tiene ninguna.
 */
export function RequestActions({ request, canQuote, canModify }: RequestActionsProps) {
  const navigate = useNavigate()
  if (!isOpen(request.status) || (!canQuote && !canModify)) return null

  return (
    <div className="detail-header__actions">
      {canModify && (
        <>
          {/* CU-68 no tiene endpoint. La etiqueta va fuera del botón para que su nombre sea solo "Modificar". */}
          <Button variant="secondary" disabled>
            Modificar
          </Button>
          <span title="El sistema todavía no lo soporta">
            <Badge variant="ambar">A futuro</Badge>
          </span>
        </>
      )}
      {canQuote && (
        <>
          {/* La desestimación la conecta la HU-62. */}
          <Button variant="secondary" disabled>
            Desestimar
          </Button>
          <Button onClick={() => void navigate(`/cotizar/${request.id}`)}>
            {request.quotations.length > 0 ? 'Nueva cotización' : 'Cotizar'}
          </Button>
        </>
      )}
    </div>
  )
}
