import { LinkFilesToPart } from './link-files-to-part.use-case';
import { FilesWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileBelongsToOtherPart } from '../../domain/errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../../domain/errors/file-not-found.error';

describe('LinkFilesToPart', () => {
  it('asocia a la pieza los archivos sin pieza y los guarda', async () => {
    const world = new FilesWorld();
    const drawing = world.file();
    const model = world.file({ extension: 'step', documentType: 'MODEL_3D' });

    await new LinkFilesToPart(world.files).execute({
      fileIds: [drawing.getId(), model.getId()],
      quoteRequestId: REQUEST_ID,
      partId: 7,
      treePartIds: [7],
    });

    expect(world.files.saveCalls).toHaveLength(1);
    expect([await world.savedPartId(drawing.getId()), await world.savedPartId(model.getId())]).toEqual([7, 7]);
  });

  it('guarda una sola vez el archivo repetido en el pedido', async () => {
    const world = new FilesWorld();
    const drawing = world.file();

    await new LinkFilesToPart(world.files).execute({
      fileIds: [drawing.getId(), drawing.getId()],
      quoteRequestId: REQUEST_ID,
      partId: 7,
      treePartIds: [7],
    });

    expect(world.files.saveCalls[0]).toHaveLength(1);
  });

  it('rechaza el archivo inexistente y no guarda nada', async () => {
    const world = new FilesWorld();
    const drawing = world.file();

    await expect(
      new LinkFilesToPart(world.files).execute({
        fileIds: [drawing.getId(), '00000000-0000-4000-8000-00000000ffff'],
        quoteRequestId: REQUEST_ID,
        partId: 7,
        treePartIds: [7],
      }),
    ).rejects.toThrow(FileNotFound);

    expect(world.files.saveCalls).toEqual([]);
    expect(await world.savedPartId(drawing.getId())).toBeNull();
  });

  it('rechaza el pedido entero si un archivo es de otra pieza y no guarda nada', async () => {
    const world = new FilesWorld();
    const free = world.file();
    const taken = world.file({ partId: 3 });

    await expect(
      new LinkFilesToPart(world.files).execute({
        fileIds: [free.getId(), taken.getId()],
        quoteRequestId: REQUEST_ID,
        partId: 7,
        treePartIds: [7],
      }),
    ).rejects.toThrow(FileBelongsToOtherPart);

    expect(world.files.saveCalls).toEqual([]);
  });

  it.each(['PURCHASE_ORDER', 'QUOTE_DOCUMENT'] as const)(
    'rechaza como inexistente un archivo %s',
    async (documentType) => {
      const world = new FilesWorld();
      const file = world.file({ documentType });

      await expect(
        new LinkFilesToPart(world.files).execute({
          fileIds: [file.getId()],
          quoteRequestId: REQUEST_ID,
          partId: 7,
          treePartIds: [7],
        }),
      ).rejects.toThrow(FileNotFound);

      expect(world.files.saveCalls).toEqual([]);
    },
  );

  it('acepta el archivo de otra pieza del árbol y conserva la suya', async () => {
    const world = new FilesWorld();
    const file = world.file({ partId: 3 });

    await new LinkFilesToPart(world.files).execute({
      fileIds: [file.getId()],
      quoteRequestId: REQUEST_ID,
      partId: 7,
      treePartIds: [3, 7],
    });

    expect(await world.savedPartId(file.getId())).toBe(3);
  });
});
