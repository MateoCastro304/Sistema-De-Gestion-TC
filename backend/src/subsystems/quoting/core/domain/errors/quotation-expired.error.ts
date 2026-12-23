import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La oferta venció por fecha aunque el control diario todavía no la marcó como vencida (RN29, escenario 17). */
export class QuotationExpired extends DomainError {
  readonly code = 'QUOTATION_EXPIRED';

  /** `expiresAt` es `YYYY-MM-DD`. */
  constructor(readonly expiresAt: string) {
    super(
      `La oferta venció el ${QuotationExpired.display(expiresAt)} y no puede adjudicarse, aunque el control diario ` +
        'todavía no la marcó como Vencido. Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla.',
    );
  }

  private static display(date: string): string {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }
}
