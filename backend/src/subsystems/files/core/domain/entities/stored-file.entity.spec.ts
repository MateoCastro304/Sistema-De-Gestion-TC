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
      hasPrintable: false,
    });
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
