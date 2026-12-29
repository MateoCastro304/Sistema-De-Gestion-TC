import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

/** Caso de uso: emitir el borrador de una cotización (CU-14, C4). */
@Injectable()
export class IssueQuotation {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  /**
   * Emite el borrador (CU-14, C4): lo pasa a cotizado con la fecha de hoy y su vencimiento, y guarda los importes
   * calculados con los datos vigentes (RN25). El cambio de estado queda en el historial con quien la emitió (RN49),
   * junto con la emisión. Devuelve el id de la cotización.
   */
  async execute(input: { quotationId: number; userId: number }): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const change = quotation.issue(this.clock.today(), this.clock.now(), input.userId);
    await this.transactions.runInTransaction(async () => {
      // Escritura condicional: si otro pedido la emitió o la eliminó después de leerla, no escribe nada.
      if (!(await this.quotations.saveStatusChange(input.quotationId, change))) {
        throw new QuotationNotDraft();
      }
      await this.quotations.save(quotation);
    });
    return { quotationId: input.quotationId };
  }
}
