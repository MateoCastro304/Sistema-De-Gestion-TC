import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { NewItemProps, QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { CatalogDirectory } from '../../../domain/ports/catalog-directory.port';
import { ItemDocuments } from '../../../domain/ports/item-documents.port';
import { PartDirectory, PartSelection } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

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
   * Registra el ítem y, si es nueva, la pieza, en una sola operación (CU-14.1). Orden de los chequeos: los `404`
   * (la cotización, lo que usa del catálogo, los archivos y la pieza), después los `409` (la cotización tiene que ser
   * un borrador, la pieza no choca con otra, los archivos no son de otra pieza) y, por último, el `400` del contenido
   * del ítem. Devuelve el id de la cotización.
   */
  async execute(input: RegisterQuoteItemInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const catalog = await this.catalog.resolve(QuoteItem.referencesOf(input));
    await this.documents.assertExist(input.documentIds ?? []);

    await this.transactions.runInTransaction(async () => {
      const part = await this.parts.register({
        factoryId: quotation.getFactoryId(),
        userId: input.userId,
        part: input.part,
      });
      quotation.assertDraft();
      const documentIds = input.documentIds ?? [];
      if (documentIds.length > 0) {
        await this.documents.attach({ documentIds, quoteRequestId: quotation.getQuoteRequestId(), partId: part.id });
      }
      quotation.registerItem({ ...input, partId: part.id }, catalog);
      await this.quotations.save(quotation);
    });

    return { quotationId: input.quotationId };
  }
}
