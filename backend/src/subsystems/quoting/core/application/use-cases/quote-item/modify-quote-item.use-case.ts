import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { ItemChanges, QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { CatalogDirectory } from '../../../domain/ports/catalog-directory.port';
import { ItemDocuments } from '../../../domain/ports/item-documents.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

export type ModifyQuoteItemInput = { quotationId: number; itemId: number; changes: ItemChanges };

@Injectable()
export class ModifyQuoteItem {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly catalog: CatalogDirectory,
    private readonly documents: ItemDocuments,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Modifica un ítem de un borrador: solo cambia lo que llega y todo se aplica junto o no se aplica nada (D-95).
   * Orden: los `404` (la cotización, el ítem, lo que usa del catálogo y los archivos), después los `409` (la
   * cotización tiene que ser un borrador y los archivos no pueden ser de otra pieza) y, por último, el `400` del
   * contenido. Devuelve el id de la cotización.
   */
  async execute(input: ModifyQuoteItemInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const item = quotation.getItem(input.itemId);
    const catalog = await this.catalog.resolve(QuoteItem.referencesOf(input.changes));
    await this.documents.assertExist(input.changes.documentIds ?? []);

    await this.transactions.runInTransaction(async () => {
      quotation.assertDraft();
      const documentIds = input.changes.documentIds ?? [];
      if (documentIds.length > 0) {
        await this.documents.attach({
          documentIds,
          quoteRequestId: quotation.getQuoteRequestId(),
          partId: item.getPartId(),
        });
      }
      quotation.modifyItem(input.itemId, input.changes, catalog);
      await this.quotations.save(quotation);
    });

    return { quotationId: input.quotationId };
  }
}
