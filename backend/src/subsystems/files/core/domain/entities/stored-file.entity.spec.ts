import { FilesWorld, REQUEST_ID } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileBelongsToOtherPart } from '../errors/file-belongs-to-other-part.error';
import { FileNotFound } from '../errors/file-not-found.error';
import { FileNotInRequest } from '../errors/file-not-in-request.error';
import { FileNotPendingPreview } from '../errors/file-not-pending-preview.error';
import { PreviewNotAvailable } from '../errors/preview-not-available.error';
import { PreviewNotReady } from '../errors/preview-not-ready.error';
import { PrintableNotAvailable } from '../errors/printable-not-available.error';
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
    ['xlsx', 'OTHER'],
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

  it('al confirmar un XLSX queda sin vista previa y fuera de la cola; un PDF sigue en PROCESSING', () => {
    const sheet = newFile({ extension: 'xlsx', documentType: 'PURCHASE_ORDER' });
    const pdf = newFile();

    sheet.confirmUpload(CREATED_AT, 'files', sheet.keptKeyFor('uno'));
    pdf.confirmUpload(CREATED_AT, 'files', pdf.keptKeyFor('uno'));

    expect(sheet.toSnapshot()).toMatchObject({ previewStatus: 'NO_PREVIEW', processedAt: CREATED_AT });
    expect([sheet.isPendingPreview(), sheet.hasConverter()]).toEqual([false, false]);
    expect([pdf.isPendingPreview(), pdf.hasConverter()]).toEqual([true, true]);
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

// Cola de vistas previas, vista e imprimible (DTC-245, ADR-017).
describe('StoredFile (vistas previas)', () => {
  const NOW = new Date('2026-12-22T10:00:00.000Z');
  const minutesAfter = (minutes: number): Date => new Date(NOW.getTime() + minutes * 60_000);
  const outcome = {
    previewFormat: 'PDF' as const,
    thumbnailKey: 'derivatives/x/thumbnail.png',
    previewKey: 'derivatives/x/preview.pdf',
    printableKey: null,
  };

  /** Un archivo confirmado y esperando su vista previa. */
  const pending = (overrides: { extension?: string } = {}): StoredFile => {
    const file = newFile({ extension: 'pdf', ...overrides });
    file.confirmUpload(CREATED_AT, 'files', file.keptKeyFor('uno'));
    return file;
  };

  describe('cola', () => {
    it('está en la cola solo confirmado y sin resolver', () => {
      expect(newFile().isPendingPreview()).toBe(false);
      expect(pending().isPendingPreview()).toBe(true);
      const done = pending();
      done.completePreview(NOW, outcome);
      expect(done.isPendingPreview()).toBe(false);
    });

    it('le toca si no tiene espera ni bloqueo', () => {
      expect(pending().isDueForPreview(NOW)).toBe(true);
      expect(newFile().isDueForPreview(NOW)).toBe(false);
    });

    it('no le toca con el bloqueo vigente y sí a los 10 minutos exactos', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);

      expect(file.isDueForPreview(minutesAfter(9))).toBe(false);
      expect(file.isDueForPreview(minutesAfter(10))).toBe(true);
    });

    it('no le toca antes de su espera y sí al cumplirse', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);
      file.failPreviewAttempt(NOW, 'timeout', 'INFRASTRUCTURE');

      expect(file.isDueForPreview(minutesAfter(0.99))).toBe(false);
      expect(file.isDueForPreview(minutesAfter(1))).toBe(true);
    });
  });

  describe('intentos', () => {
    it('cada intento se cuenta y bloquea el archivo', () => {
      const file = pending();

      file.beginPreviewAttempt(NOW);

      expect(file.toSnapshot()).toMatchObject({ processingAttempts: 1, processingLockedAt: NOW, nextAttemptAt: null });
    });

    it.each([
      [1, 1],
      [2, 5],
      [3, 15],
    ])('tras la falla de infraestructura del intento %i espera %i minutos', (attempts, minutes) => {
      const file = pending();
      for (let attempt = 1; attempt < attempts; attempt += 1) {
        file.beginPreviewAttempt(NOW);
        file.failPreviewAttempt(NOW, 'timeout', 'INFRASTRUCTURE');
      }
      file.beginPreviewAttempt(NOW);

      file.failPreviewAttempt(NOW, 'timeout', 'INFRASTRUCTURE');

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'PROCESSING',
        processingError: 'timeout',
        processingLockedAt: null,
        nextAttemptAt: minutesAfter(minutes),
      });
    });

    it('al cuarto intento fallido por infraestructura queda sin vista previa', () => {
      const file = pending();
      for (let attempt = 1; attempt <= 4; attempt += 1) {
        file.beginPreviewAttempt(NOW);
        file.failPreviewAttempt(NOW, 'timeout', 'INFRASTRUCTURE');
      }

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processedAt: NOW,
        processingError: 'timeout',
        nextAttemptAt: null,
      });
    });

    it('una falla definitiva deja sin vista previa en el primer intento', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);

      file.failPreviewAttempt(NOW, 'Archivo corrupto', 'DEFINITIVE');

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processingAttempts: 1,
        processingError: 'Archivo corrupto',
        processingLockedAt: null,
      });
    });

    it('recorta el error a lo que entra en la columna', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);

      file.failPreviewAttempt(NOW, 'x'.repeat(2000), 'DEFINITIVE');

      expect(file.toSnapshot().processingError).toHaveLength(1000);
    });

    it.each([
      ['empezar un intento', (file: StoredFile) => file.beginPreviewAttempt(NOW)],
      ['cerrarlo con un resultado', (file: StoredFile) => file.completePreview(NOW, outcome)],
      ['cerrarlo con una falla', (file: StoredFile) => file.failPreviewAttempt(NOW, 'x', 'DEFINITIVE')],
    ])('no se puede %s en un archivo sin confirmar', (_accion, act) => {
      expect(() => act(newFile())).toThrow(FileNotPendingPreview);
    });

    it('no se puede procesar un archivo ya resuelto', () => {
      const file = pending();
      file.completePreview(NOW, outcome);

      expect(() => file.beginPreviewAttempt(NOW)).toThrow(FileNotPendingPreview);
    });
  });

  describe('resultado del conversor', () => {
    it('con miniatura y vista web queda lista', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);

      file.completePreview(NOW, { ...outcome, printableKey: 'derivatives/x/printable.pdf' });

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'READY',
        previewFormat: 'PDF',
        previewKey: 'derivatives/x/preview.pdf',
        thumbnailKey: 'derivatives/x/thumbnail.png',
        printableKey: 'derivatives/x/printable.pdf',
        processedAt: NOW,
        processingError: null,
        processingLockedAt: null,
      });
      expect(file.hasPrintable()).toBe(true);
    });

    it('sin miniatura no es una vista previa lista: queda sin vista previa', () => {
      const file = pending();
      file.beginPreviewAttempt(NOW);

      file.completePreview(NOW, { ...outcome, thumbnailKey: null });

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        thumbnailKey: null,
        previewKey: null,
        printableKey: null,
      });
    });
  });

  describe('formatos sin conversor', () => {
    it.each([
      ['sldprt', false],
      ['step', true],
      ['pdf', true],
    ])('.%s tiene conversor: %s', (extension, expected) => {
      expect(newFile({ extension }).hasConverter()).toBe(expected);
    });

    it('pasa a sin vista previa sin gastar intentos y con su motivo', () => {
      const file = pending({ extension: 'sldprt' });

      file.markWithoutConverter(NOW);

      expect(file.toSnapshot()).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processingAttempts: 0,
        processedAt: NOW,
        processingError: 'Formato sin conversor: SLDPRT',
      });
    });
  });

  describe('claves de los derivados', () => {
    it.each([
      ['pdf', 'preview.pdf'],
      ['dwg', 'preview.pdf'],
      ['dxf', 'preview.pdf'],
      ['step', 'preview.glb'],
      ['stp', 'preview.glb'],
      ['iges', 'preview.glb'],
      ['igs', 'preview.glb'],
      ['stl', 'preview.glb'],
      ['obj', 'preview.glb'],
      ['png', 'preview.png'],
      ['jpg', 'preview.jpg'],
      ['jpeg', 'preview.jpeg'],
    ])('.%s escribe la vista en %s', (extension, preview) => {
      const targets = newFile({ extension }).previewTargets();

      expect(targets).toEqual({
        thumbnailKey: 'derivatives/abc/thumbnail.png',
        previewKey: `derivatives/abc/${preview}`,
      });
    });
  });

  describe('claves a borrar', () => {
    const confirmed = (extension: string): StoredFile => {
      const file = newFile({ extension });
      file.confirmUpload(CREATED_AT, 'files', file.keptKeyFor('uno'));
      return file;
    };

    it('de un confirmado son el original y los derivados del conversor, aunque todavía no figuren guardados', () => {
      const file = confirmed('pdf');

      expect(file.keptObjectKeys()).toEqual([
        'files/abc/uno/original',
        'derivatives/abc/thumbnail.png',
        'derivatives/abc/preview.pdf',
      ]);
      expect(file.uploadKey()).toBe('files/abc/original');
    });

    it.each(['xlsx', 'sldprt'])('un .%s, sin conversor, solo tiene el original', (extension) => {
      expect(confirmed(extension).keptObjectKeys()).toEqual(['files/abc/uno/original']);
    });

    it('suma el imprimible que dejó el conversor, sin repetir claves', () => {
      const file = confirmed('dwg');
      file.beginPreviewAttempt(CREATED_AT);
      file.completePreview(CREATED_AT, {
        previewFormat: 'PDF',
        thumbnailKey: 'derivatives/abc/thumbnail.png',
        previewKey: 'derivatives/abc/preview.pdf',
        printableKey: 'derivatives/abc/printable.pdf',
      });

      expect(file.keptObjectKeys()).toEqual([
        'files/abc/uno/original',
        'derivatives/abc/thumbnail.png',
        'derivatives/abc/preview.pdf',
        'derivatives/abc/printable.pdf',
      ]);
    });
  });

  describe('vista web e imprimible', () => {
    it('la vista lista devuelve su clave, su formato y su familia', () => {
      const file = pending();
      file.completePreview(NOW, outcome);

      expect(file.previewDelivery()).toEqual({ key: 'derivatives/x/preview.pdf', format: 'PDF', category: 'TWO_D' });
    });

    it('en PROCESSING la vista y el imprimible no están listos', () => {
      const file = pending();

      expect(() => file.previewDelivery()).toThrow(PreviewNotReady);
      expect(() => file.printableDelivery()).toThrow(PreviewNotReady);
    });

    it('sin vista previa no hay vista ni imprimible', () => {
      const file = pending({ extension: 'sldprt' });
      file.markWithoutConverter(NOW);

      expect(() => file.previewDelivery()).toThrow(PreviewNotAvailable);
      expect(() => file.printableDelivery()).toThrow(PrintableNotAvailable);
    });

    it('listo sin imprimible, el imprimible no existe', () => {
      const file = pending();
      file.completePreview(NOW, outcome);

      expect(() => file.printableDelivery()).toThrow(PrintableNotAvailable);
    });

    it('listo con imprimible, devuelve su clave', () => {
      const file = pending();
      file.completePreview(NOW, { ...outcome, printableKey: 'derivatives/x/printable.pdf' });

      expect(file.printableDelivery()).toBe('derivatives/x/printable.pdf');
    });
  });
});

describe('StoredFile (tipos de la solicitud y árbol de piezas)', () => {
  it.each(['PURCHASE_ORDER', 'QUOTE_DOCUMENT'] as const)('un %s no se vincula a una pieza', (documentType) => {
    const file = new FilesWorld().file({ documentType });

    expect(() => file.linkToPart(REQUEST_ID, 7)).toThrow(FileNotFound);
    expect(file.getPartId()).toBeNull();
  });

  it('el archivo de una pieza del mismo árbol conserva la suya', () => {
    const file = new FilesWorld().file({ partId: 3 });

    file.linkToPart(REQUEST_ID, 7, [3, 7]);

    expect(file.getPartId()).toBe(3);
  });

  it('el archivo de una pieza fuera del árbol se rechaza', () => {
    const file = new FilesWorld().file({ partId: 3 });

    expect(() => file.linkToPart(REQUEST_ID, 7, [7, 8])).toThrow(FileBelongsToOtherPart);
  });
});
