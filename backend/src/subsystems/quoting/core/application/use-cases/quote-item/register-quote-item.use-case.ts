import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { NewComponentProps, NewItemProps, QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { CatalogDirectory } from '../../../domain/ports/catalog-directory.port';
import { ItemDocuments } from '../../../domain/ports/item-documents.port';
import { PartDirectory, PartSelection } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { ItemPartsAndFiles } from '../../item-parts-and-files';

/** Un componente nuevo como llega: declara su pieza en lugar de su id. */
export type NewComponentInput = Omit<NewComponentProps, 'partId' | 'components'> & {
  part: PartSelection;
  components?: NewComponentInput[];
};

export type RegisterQuoteItemInput = Omit<NewItemProps, 'partId' | 'components'> & {
  quotationId: number;
  userId: number;
  part: PartSelection;
  components?: NewComponentInput[];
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
   * Registra el ítem con sus componentes y las piezas nuevas, en una sola operación (CU-14.1, CU-14.2). Orden de los
   * chequeos: los `404` (la cotización, lo que usa del catálogo, los archivos y las piezas que ya existen), después los
   * `409` (la cotización tiene que ser un borrador, las piezas no chocan con otras, los archivos no son de otra pieza)
   * y, por último, el contenido del ítem (`400` y `422`). Devuelve el id de la cotización.
   */
  async execute(input: RegisterQuoteItemInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const catalog = await this.catalog.resolve(QuoteItem.referencesOf(input));
    await this.documents.assertExist(QuoteItem.documentIdsOf(input));

    await this.transactions.runInTransaction(async () => {
      const parts = await ItemPartsAndFiles.register(
        this.parts,
        { factoryId: quotation.getFactoryId(), userId: input.userId },
        input,
      );
      const item = parts.tree as unknown as NewItemProps;
      quotation.assertDraft();
      const files = await ItemPartsAndFiles.attach(
        this.documents,
        quotation.getQuoteRequestId(),
        QuoteItem.filesOf(item),
      );
      parts.assertAccepted();
      files.assertAccepted();
      quotation.registerItem(item, catalog);
      await this.quotations.save(quotation);
    });

    return { quotationId: input.quotationId };
  }
}
