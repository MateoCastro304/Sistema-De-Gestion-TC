import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { Quotation, QuotationCurrency } from '../../domain/entities/quotation.entity';
import { QuotingValidationError } from '../../domain/errors/quoting-validation.error';
import { QuotationRepository } from '../../domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../../domain/ports/quote-request.repository';

/** Lo que llega para crear una cotización: la solicitud, la moneda y los datos generales (CU-14). */
export type CreateQuotationInput = {
  requestId: number;
  /** El EC de la sesión: queda como responsable de la cotización (RN48). */
  userId: number;
  currency: QuotationCurrency;
  exchangeRate: number;
  validityDays: number;
  notes?: string | null;
};

/** Caso de uso: crear una cotización en borrador para una solicitud (CU-14). */
@Injectable()
export class CreateQuotation {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly quotations: QuotationRepository,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Crea una cotización en borrador para la solicitud (CU-14). Orden de los chequeos: la solicitud tiene que existir
   * y estar abierta (`409`) y después se validan los datos (`400`). El número de orden, la cotización y el estado de
   * la solicitud se guardan juntos: si algo falla, no se consume el número. Devuelve el id de la cotización.
   */
  async execute(input: CreateQuotationInput): Promise<{ quotationId: number }> {
    const request = await this.requests.findById(input.requestId);
    if (!request) {
      throw new QuotingValidationError('requestId', 'No existe una solicitud con ese identificador.');
    }
    request.assertOpen();

    const created = await this.transactions.runInTransaction(async () => {
      const sequence = await this.requests.reserveQuotationSequence(request.getId());
      const draft = Quotation.draft({
        quoteRequestId: request.getId(),
        factoryId: request.getManagerFactoryId(),
        sequence,
        responsibleUserId: input.userId,
        currency: input.currency,
        exchangeRate: input.exchangeRate,
        validityDays: input.validityDays,
        notes: input.notes ?? null,
      });
      const quotation = await this.quotations.create(draft);
      request.openQuotation();
      await this.requests.save(request);
      return quotation;
    });

    return { quotationId: created.getId() };
  }
}
