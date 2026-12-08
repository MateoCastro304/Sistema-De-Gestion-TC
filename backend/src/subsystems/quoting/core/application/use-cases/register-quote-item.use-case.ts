import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { NewItemProps, QuoteItem } from '../../domain/entities/quote-item';
import { QuotationNotFound } from '../../domain/errors/quotation-not-found.error';
import { CatalogDirectory } from '../../domain/ports/catalog-directory.port';
import { ItemDocuments } from '../../domain/ports/item-documents.port';
import { PartDirectory, PartSelection } from '../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../domain/ports/quotation.repository';

export type RegisterQuoteItemInput = Omit<NewItemProps, 'partId'> & {
  quotationId: number;
  userId: number;
  part: PartSelection;
};

@Injectable()
export class RegisterQuoteItem {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly catalog: CatalogDirectory,
    private readonly parts: PartDirectory,
    private readonly documents: ItemDocuments,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Registra el ítem y, si es nueva, la pieza, en una sola operación (CU-14.1). Orden de los chequeos: la
   * cotización existe y es un borrador, lo que usa del catálogo existe, la pieza no choca con otra y, por último,
   * el contenido del ítem y de sus archivos. Devuelve el id de la cotización.
   */
  async execute(input: RegisterQuoteItemInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.assertDraft();
    const catalog = await this.catalog.resolve(QuoteItem.referencesOf(input));

    await this.transactions.runInTransaction(async () => {
      const part = await this.parts.register({
        factoryId: quotation.getFactoryId(),
        userId: input.userId,
        part: input.part,
      });
      const item = quotation.registerItem({ ...input, partId: part.id }, catalog);
      const documentIds = item.getDocumentIds();
      if (documentIds.length > 0) {
        await this.documents.attach({ documentIds, quoteRequestId: quotation.getQuoteRequestId(), partId: part.id });
      }
      await this.quotations.save(quotation);
    });

    return { quotationId: input.quotationId };
  }
}
