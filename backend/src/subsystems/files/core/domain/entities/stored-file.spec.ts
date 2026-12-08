import { FilesWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';

describe('StoredFile', () => {
  describe('linkToPart', () => {
    it('asocia a la pieza el archivo sin pieza', () => {
      const file = new FilesWorld().file();

      file.linkToPart(REQUEST_ID, 7);

      expect(file.getPartId()).toBe(7);
    });

    it('no cambia nada si el archivo ya es de esa misma pieza', () => {
      const file = new FilesWorld().file({ partId: 7 });

      file.linkToPart(REQUEST_ID, 7);

      expect(file.getPartId()).toBe(7);
    });

    it('rechaza el archivo de otra solicitud sobre documentIds', () => {
      const file = new FilesWorld().file({ quoteRequestId: 99 });

      expect(() => file.linkToPart(REQUEST_ID, 7)).toThrow(FileNotInRequest);
      expect(file.getPartId()).toBeNull();
    });

    it('rechaza el archivo que ya es de otra pieza', () => {
      const file = new FilesWorld().file({ partId: 3 });

      expect(() => file.linkToPart(REQUEST_ID, 7)).toThrow(FileBelongsToOtherPart);
      expect(file.getPartId()).toBe(3);
    });

    it('trata como inexistente el archivo con la subida sin confirmar', () => {
      const file = new FilesWorld().file({ confirmed: false });

      expect(() => file.linkToPart(REQUEST_ID, 7)).toThrow(FileNotFound);
    });
  });

  describe('category', () => {
    it.each([
      ['pdf', 'TWO_D'],
      ['dwg', 'TWO_D'],
      ['step', 'THREE_D'],
      ['sldprt', 'THREE_D'],
      ['png', 'IMAGE'],
      ['jpeg', 'IMAGE'],
    ])('la extensión %s es %s', (extension, category) => {
      expect(new FilesWorld().file({ extension }).category()).toBe(category);
    });
  });

  describe('readyThumbnailKey', () => {
    it('solo devuelve la miniatura cuando la vista previa está lista', () => {
      const world = new FilesWorld();

      expect(world.file({ thumbnailKey: 'a/t.png' }).readyThumbnailKey()).toBe('a/t.png');
      expect(world.file({ thumbnailKey: 'a/t.png', previewStatus: 'PROCESSING' }).readyThumbnailKey()).toBeNull();
      expect(world.file({ thumbnailKey: null, previewStatus: 'NO_PREVIEW' }).readyThumbnailKey()).toBeNull();
    });
  });
});
