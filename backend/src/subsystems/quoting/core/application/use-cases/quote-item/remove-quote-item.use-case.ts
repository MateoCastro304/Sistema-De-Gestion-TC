import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { ItemPartsAndFiles } from '../../item-parts-and-files';

@Injectable()
export class RemoveQuoteItem {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly parts: PartDirectory,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Elimina el ítem de un borrador con todos sus componentes, renumera los demás y recalcula los totales. Cada pieza
   * se elimina con su último ítem (RN47); los archivos quedan sin pieza.
   */
  async execute(input: { quotationId: number; itemId: number }): Promise<void> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const removed = quotation.removeItem(input.itemId);

    await this.transactions.runInTransaction(async () => {
      await this.quotations.save(quotation);
      await ItemPartsAndFiles.deleteUnused(this.parts, this.quotations, removed.partIds());
    });
  }
}
