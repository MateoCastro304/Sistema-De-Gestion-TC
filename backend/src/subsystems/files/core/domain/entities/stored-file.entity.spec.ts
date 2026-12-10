import { FilesWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';
import { NewStoredFile, StoredFile } from './stored-file.entity';

const CREATED_AT = new Date('2026-11-20T12:00:00.000Z');

const newFile = (overrides: Partial<NewStoredFile> = {}): StoredFile =>
  StoredFile.create({
    id: 'abc',
    bucket: 'b',
    owner: { entityType: 'QUOTE_REQUEST', entityId: 1 },
    documentType: 'DRAWING',
    originalName: ' plano.pdf ',
    extension: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 100,
    uploadedByUserId: 2,
    createdAt: CREATED_AT,
    ...overrides,
  });

const later = (milliseconds: number): Date => new Date(CREATED_AT.getTime() + milliseconds);

describe('StoredFile', () => {
  it('nace sin confirmar, en PROCESSING, con el nombre recortado y su clave', () => {
    expect(newFile().toSnapshot()).toMatchObject({
      originalName: 'plano.pdf',
      key: 'files/abc/original',
      uploadConfirmedAt: null,
      previewStatus: 'PROCESSING',
      partId: null,
      thumbnailKey: null,
      printableKey: null,
    });
    expect(newFile().hasPrintable()).toBe(false);
  });

  it.each([
    ['pdf', 'TWO_D'],
    ['dwg', 'TWO_D'],
    ['dxf', 'TWO_D'],
    ['jpg', 'IMAGE'],
    ['jpeg', 'IMAGE'],
    ['png', 'IMAGE'],
    ['step', 'THREE_D'],
    ['obj', 'THREE_D'],
  ])('clasifica .%s como %s', (extension, category) => {
    expect(newFile({ extension }).getCategory()).toBe(category);
  });

  it('la URL de subida vale a los 30 minutos exactos y vence al superarlos', () => {
    expect(newFile().isUploadUrlExpired(later(30 * 60_000))).toBe(false);
    expect(newFile().isUploadUrlExpired(later(30 * 60_000 + 1))).toBe(true);
  });

  it('solo coincide lo subido con el tamaño declarado', () => {
    expect([99, 100, 101].map((size) => newFile().matchesUpload(size))).toEqual([false, true, false]);
  });

  it('cada intento de confirmación tiene su clave, y confirmar la deja como clave del archivo', () => {
    const file = newFile();
    expect([file.keptKeyFor('uno'), file.keptKeyFor('dos')]).toEqual([
      'files/abc/uno/original',
      'files/abc/dos/original',
    ]);

    file.confirmUpload(CREATED_AT, 'files', file.keptKeyFor('uno'));

    expect(file.toSnapshot()).toMatchObject({ bucket: 'files', key: 'files/abc/uno/original' });
  });

  it('pertenece solo a su entidad', () => {
    expect(newFile().belongsTo({ entityType: 'QUOTE_REQUEST', entityId: 1 })).toBe(true);
    expect(newFile().belongsTo({ entityType: 'QUOTE_REQUEST', entityId: 2 })).toBe(false);
    expect(newFile().belongsTo({ entityType: 'PART', entityId: 1 })).toBe(false);
  });
});

// Asociación a la pieza y miniatura (HU-14.1).
describe('StoredFile (piezas y vista previa)', () => {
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

  describe('getCategory', () => {
    it.each([
      ['pdf', 'TWO_D'],
      ['dwg', 'TWO_D'],
      ['step', 'THREE_D'],
      ['sldprt', 'THREE_D'],
      ['png', 'IMAGE'],
      ['jpeg', 'IMAGE'],
    ])('la extensión %s es %s', (extension, category) => {
      expect(new FilesWorld().file({ extension }).getCategory()).toBe(category);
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
