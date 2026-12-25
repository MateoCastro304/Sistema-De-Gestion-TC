import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { ExistingComponentChanges, ItemChanges, QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { CatalogDirectory } from '../../../domain/ports/catalog-directory.port';
import { ItemDocuments } from '../../../domain/ports/item-documents.port';
import { PartDirectory } from '../../../domain/ports/part-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { ItemPartsAndFiles } from '../../item-parts-and-files';
import { NewComponentInput } from './register-quote-item.use-case';

/** Con `id` modifica ese componente; sin `id` es uno nuevo, que declara su pieza. */
export type ComponentChangeInput =
  | (Omit<ExistingComponentChanges, 'components'> & { components?: ComponentChangeInput[] })
  | (NewComponentInput & { id?: undefined });

export type ItemChangesInput = Omit<ItemChanges, 'components'> & { components?: ComponentChangeInput[] };

export type ModifyQuoteItemInput = { quotationId: number; itemId: number; userId: number; changes: ItemChangesInput };

@Injectable()
export class ModifyQuoteItem {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly catalog: CatalogDirectory,
    private readonly parts: PartDirectory,
    private readonly documents: ItemDocuments,
    private readonly transactions: TransactionManagerPort,
  ) {}

  /**
   * Modifica un ítem de un borrador y sus componentes: solo cambia lo que llega y todo se aplica junto o no se aplica
   * nada (D-95, D-107). Orden: el material obligatorio de una pieza individual (`400` de forma), los `404` (la cotización, el
   * ítem, lo que usa del catálogo, los archivos y las piezas),
   * después los `409` (la cotización tiene que ser un borrador, las piezas y los archivos) y, por último, el contenido
   * (`400` y `422`). Las piezas que solo figuraban en los componentes eliminados se eliminan (RN47). Devuelve el id de
   * la cotización.
   */
  async execute(input: ModifyQuoteItemInput): Promise<{ quotationId: number }> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const item = quotation.getItem(input.itemId);
    item.assertKeepsRequiredMaterial(input.changes);
    const catalog = await this.catalog.resolve(QuoteItem.referencesOf(input.changes));
    await this.documents.assertExist(QuoteItem.documentIdsOf(input.changes));

    await this.transactions.runInTransaction(async () => {
      const parts = await ItemPartsAndFiles.register(
        this.parts,
        { factoryId: quotation.getFactoryId(), userId: input.userId },
        input.changes,
      );
      const changes = parts.tree as ItemChanges;
      quotation.assertDraft();
      const files = await ItemPartsAndFiles.attach(
        this.documents,
        quotation.getQuoteRequestId(),
        item.filesAfter(changes),
      );
      parts.assertAccepted();
      files.assertAccepted();
      const partsBefore = item.partIds();
      quotation.modifyItem(input.itemId, changes, catalog);
      await this.quotations.save(quotation);
      const kept = new Set(item.partIds());
      await ItemPartsAndFiles.deleteUnused(
        this.parts,
        this.quotations,
        partsBefore.filter((partId) => !kept.has(partId)),
      );
    });

    return { quotationId: input.quotationId };
  }
}
