import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** La oferta venció por fecha aunque el control diario todavía no la marcó como vencida (RN29, escenario 17). */
export class QuotationExpired extends ConflictError {
  readonly code = 'QUOTATION_EXPIRED';

  /** `quotationCode` es `COT-123-1` y `expiresAt`, `YYYY-MM-DD`. */
  constructor(
    quotationCode: string,
    readonly expiresAt: string,
  ) {
    super(
      `La oferta de ${quotationCode} venció el ${QuotationExpired.display(expiresAt)} y no puede adjudicarse. ` +
        'Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla.',
    );
  }

  private static display(date: string): string {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }
}
