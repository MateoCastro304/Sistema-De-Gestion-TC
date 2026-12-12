import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** Lo que se intentó agregar a la solicitud cerrada. */
export type ClosedRequestAddition = 'DOCUMENTS' | 'QUOTATIONS';

/**
 * La solicitud está concluida o desestimada (RN45): no admite documentación ni
 * cotizaciones nuevas (RN05). El mensaje dice cuál de las dos se intentó.
 */
export class QuoteRequestClosed extends ConflictError {
  readonly code = 'QUOTATION_REQUEST_CLOSED';

  private static readonly MESSAGES: Record<ClosedRequestAddition, string> = {
    DOCUMENTS: 'La solicitud está cerrada: no admite documentación nueva.',
    QUOTATIONS: 'La solicitud está cerrada: no admite nuevas cotizaciones.',
  };

  constructor(readonly attempted: ClosedRequestAddition) {
    super(QuoteRequestClosed.MESSAGES[attempted]);
  }
}
