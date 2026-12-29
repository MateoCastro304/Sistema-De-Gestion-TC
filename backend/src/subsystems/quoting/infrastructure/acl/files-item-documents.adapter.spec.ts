import type { GetFileViews } from '../../../files/core/application/use-cases/get-file-views.use-case';
import type { LinkFilesToPart } from '../../../files/core/application/use-cases/link-files-to-part.use-case';
import { DocumentNotFound } from '../../core/domain/errors/document-not-found.error';
import { FilesItemDocumentsAdapter } from './files-item-documents.adapter';

const FILE_ID = 'c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12';

describe('FilesItemDocumentsAdapter', () => {
  const link = jest.fn();
  const views = jest.fn();
  const documents = new FilesItemDocumentsAdapter(
    { execute: link } as unknown as LinkFilesToPart,
    { execute: views } as unknown as GetFileViews,
  );

  beforeEach(() => jest.resetAllMocks());

  it('asocia los archivos a la pieza del ítem, informando las piezas de su árbol', async () => {
    link.mockResolvedValue(undefined);

    await documents.attach({ documentIds: [FILE_ID], quoteRequestId: 12, partId: 7, treePartIds: [7, 8] });

    expect(link).toHaveBeenCalledWith({ fileIds: [FILE_ID], quoteRequestId: 12, partId: 7, treePartIds: [7, 8] });
  });

  it('rechaza el archivo que no figura entre los existentes', async () => {
    views.mockResolvedValue([]);

    await expect(documents.assertExist([FILE_ID])).rejects.toThrow(DocumentNotFound);
  });
});
