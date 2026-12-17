import { Button, Modal } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { formatWeekdayDate } from '../utils/format'

interface ExpiredQuotationModalProps {
  quotation: Pick<Quotation, 'code' | 'expiresAt'>
  onClose: () => void
}

/**
 * La oferta ya venció aunque el control diario todavía no la marcó como
 * Vencido (CU-23, A5; prototipo, `irOC`): no se puede adjudicar.
 */
export function ExpiredQuotationModal({ quotation, onClose }: ExpiredQuotationModalProps) {
  return (
    <Modal open size="sm" onClose={onClose} title="La cotización está vencida" footer={<Button onClick={onClose}>Entendido</Button>}>
      <p>
        La oferta de <strong>{quotation.code}</strong> venció el{' '}
        {quotation.expiresAt ? formatWeekdayDate(quotation.expiresAt) : ''} y no puede adjudicarse, aunque el control
        diario todavía no la marcó como Vencido. Si el cliente sigue interesado, el Encargado de Cotización puede
        recotizarla.
      </p>
    </Modal>
  )
}
