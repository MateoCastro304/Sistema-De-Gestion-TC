import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';
import type { QuotationStatus } from '../entities/quotation.entity';

/** Una cotización que impide desestimar su solicitud. `expiresAt` es `YYYY-MM-DD`. */
export type BlockingQuotation = {
  id: number;
  code: string;
  status: QuotationStatus;
  expiresAt: string | null;
};

/**
 * La solicitud tiene cotizaciones adjudicadas o cotizadas vigentes (CU-62, A1). Las informa todas; si alguna está
 * adjudicada, el mensaje es el de adjudicadas.
 */
export class QuoteRequestNotDismissable extends ConflictError {
  readonly code = 'QUOTATION_REQUEST_NOT_DISMISSABLE';

  constructor(
    requestCode: string,
    readonly blockingQuotations: BlockingQuotation[],
  ) {
    super(QuoteRequestNotDismissable.messageFor(requestCode, blockingQuotations));
  }

  private static messageFor(requestCode: string, blocking: BlockingQuotation[]): string {
    if (blocking.every((quotation) => quotation.status === 'QUOTED')) {
      return `La solicitud ${requestCode} tiene cotizaciones vigentes: se podrá cerrar cuando venzan.`;
    }
    return (
      `La solicitud ${requestCode} tiene cotizaciones adjudicadas: el cliente aprobó un trabajo, así que no ` +
      'terminó sin trabajo. Se cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final.'
    );
  }
}
