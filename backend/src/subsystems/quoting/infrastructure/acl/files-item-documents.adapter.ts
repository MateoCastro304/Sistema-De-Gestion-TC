import { Injectable } from '@nestjs/common';
import { GetFileViews } from '../../../files/core/application/use-cases/get-file-views.use-case';
import { LinkFilesToPart } from '../../../files/core/application/use-cases/link-files-to-part.use-case';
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

  async attach(input: { documentIds: string[]; quoteRequestId: number; partId: number }): Promise<ItemDocument[]> {
    await this.linkFilesToPart.execute({
      fileIds: input.documentIds,
      quoteRequestId: input.quoteRequestId,
      partId: input.partId,
    });
    return await this.describe(input.documentIds);
  }

  async describe(documentIds: string[]): Promise<ItemDocument[]> {
    return await this.getFileViews.execute(documentIds);
  }
}
