import type { OwnedFileView } from '../../core/application/use-cases/file-view';
import { FileDownloadResponse, FilePreviewResponse, FilePrintableResponse, FileResponse } from './files.response';

const FILE_ID = 'c4d8e2f6-9a13-4b57-8c0d-2e4f6a8b0c12';
const EXPIRES_AT = new Date('2026-11-20T13:00:00.000Z');

describe('respuestas de archivos', () => {
  it('el recurso archivo tiene exactamente las 10 claves del contrato y no expone la entidad dueña', () => {
    const view: OwnedFileView = {
      id: FILE_ID,
      type: 'DRAWING',
      category: 'TWO_D',
      fileName: 'plano.pdf',
      extension: 'pdf',
      sizeBytes: 100,
      status: 'READY',
      thumbnailUrl: 'https://files.test/t.png',
      hasPrintable: false,
      partId: 7,
      entityId: 12,
    };

    const body = FileResponse.from(view);

    expect(Object.keys(body).sort()).toEqual([
      'category',
      'extension',
      'fileName',
      'hasPrintable',
      'id',
      'partId',
      'sizeBytes',
      'status',
      'thumbnailUrl',
      'type',
    ]);
    expect(body).toEqual({
      id: FILE_ID,
      type: 'DRAWING',
      category: 'TWO_D',
      fileName: 'plano.pdf',
      extension: 'pdf',
      sizeBytes: 100,
      status: 'READY',
      thumbnailUrl: 'https://files.test/t.png',
      hasPrintable: false,
      partId: 7,
    });
  });

  it('la vista web informa el formato y el vencimiento en ISO 8601', () => {
    expect(
      FilePreviewResponse.from({
        fileId: FILE_ID,
        category: 'THREE_D',
        previewFormat: 'GLB',
        url: 'https://files.test/preview.glb',
        expiresAt: EXPIRES_AT,
      }),
    ).toEqual({
      fileId: FILE_ID,
      category: 'THREE_D',
      previewFormat: 'GLB',
      url: 'https://files.test/preview.glb',
      expiresAt: '2026-11-20T13:00:00.000Z',
    });
  });

  it('el imprimible informa solo el archivo, la URL y el vencimiento', () => {
    expect(
      FilePrintableResponse.from({ fileId: FILE_ID, url: 'https://files.test/printable.pdf', expiresAt: EXPIRES_AT }),
    ).toEqual({ fileId: FILE_ID, url: 'https://files.test/printable.pdf', expiresAt: '2026-11-20T13:00:00.000Z' });
  });

  it('la descarga incluye el nombre original del archivo', () => {
    expect(
      FileDownloadResponse.from({
        fileId: FILE_ID,
        url: 'https://files.test/original',
        expiresAt: EXPIRES_AT,
        fileName: 'Eje transmisión.pdf',
      }),
    ).toEqual({
      fileId: FILE_ID,
      url: 'https://files.test/original',
      expiresAt: '2026-11-20T13:00:00.000Z',
      fileName: 'Eje transmisión.pdf',
    });
  });
});
