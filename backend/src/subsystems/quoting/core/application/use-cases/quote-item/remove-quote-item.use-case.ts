import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

@Injectable()
export class RemoveQuoteItem {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly parts: PartDirectory,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Elimina el ítem de un borrador, renumera los demás y recalcula los totales. La pieza se elimina con su último
   * ítem (RN47); los archivos quedan sin pieza.
   */
  async execute(input: { quotationId: number; itemId: number }): Promise<void> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const removed = quotation.removeItem(input.itemId);

    await this.transactions.runInTransaction(async () => {
      await this.quotations.save(quotation);
      if ((await this.quotations.countItemsUsingPart(removed.getPartId())) === 0) {
        await this.parts.delete(removed.getPartId());
      }
    });
  }
}
