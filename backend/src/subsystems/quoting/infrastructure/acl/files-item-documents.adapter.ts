import { Injectable } from '@nestjs/common';
import { GetFileViews } from '../../../files/core/application/use-cases/get-file-views.use-case';
import { LinkFilesToPart } from '../../../files/core/application/use-cases/link-files-to-part.use-case';
import { DocumentNotFound } from '../../core/domain/errors/document-not-found.error';
import { ItemDocument, ItemDocuments } from '../../core/domain/ports/item-documents.port';

/** Los archivos son de `files`: este adaptador los asocia a la pieza y los describe sin que `quoting` los conozca. */
@Injectable()
export class FilesItemDocumentsAdapter extends ItemDocuments {
  constructor(
    private readonly linkFilesToPart: LinkFilesToPart,
    private readonly getFileViews: GetFileViews,
  ) {
    super();
  }

  async assertExist(documentIds: string[]): Promise<void> {
    const found = await this.getFileViews.execute(documentIds);
    const missing = documentIds.find((id) => !found.some((view) => view.id === id));
    if (missing !== undefined) {
      throw new DocumentNotFound(missing);
    }
  }

  async attach(input: { documentIds: string[]; quoteRequestId: number; partId: number }): Promise<void> {
    await this.linkFilesToPart.execute({
      fileIds: input.documentIds,
      quoteRequestId: input.quoteRequestId,
      partId: input.partId,
      // Los componentes llegan con HU-14.2: por ahora el árbol del ítem es su sola pieza.
      treePartIds: [input.partId],
    });
  }

  async describe(documentIds: string[]): Promise<ItemDocument[]> {
    return await this.getFileViews.execute(documentIds);
  }
}
