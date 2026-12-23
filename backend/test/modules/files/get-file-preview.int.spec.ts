import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFile, snapshotFilesDb } from '../../shared/factories/file.factory';
import { createQuotationRequest } from '../../shared/factories/quotation-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

const PREVIEW_KEYS = ['category', 'expiresAt', 'fileId', 'previewFormat', 'url'];
const ONE_HOUR = 60 * 60 * 1000;
const CLOCK_TOLERANCE = 5000;

describe('Vista previa de un archivo', () => {
  let app: INestApplication;
  let api: Api;
  let requestId: number;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    await clearQuotingTables();
    requestId = (await createQuotationRequest({ userId: api.userId })).id;
  });

  describe('GET /files/{fileId}/preview', () => {
    it('devuelve la forma exacta de la vista de un PDF, con una URL firmada que vence en una hora', async () => {
      const file = await createFile({ quoteRequestId: requestId, uploadedByUserId: api.userId });
      const before = await snapshotFilesDb();
      const sentAt = Date.now();

      const res = await api.get(`/files/${file.id}/preview`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(PREVIEW_KEYS);
      expect(body).toEqual({
        fileId: file.id,
        category: 'TWO_D',
        previewFormat: 'PDF',
        url: `https://files.test/${file.previewKey}`,
        expiresAt: expect.any(String),
      });
      expect(Math.abs(Date.parse(body.expiresAt) - (sentAt + ONE_HOUR))).toBeLessThanOrEqual(CLOCK_TOLERANCE);
      expect(storage.signedReads).toEqual([{ key: file.previewKey, ttlSeconds: ONE_HOUR / 1000 }]);
      expect(await snapshotFilesDb()).toEqual(before);
    });

    it('responde 409 PREVIEW_NOT_READY mientras el archivo se procesa', async () => {
      const file = await createFile({
        quoteRequestId: requestId,
        uploadedByUserId: api.userId,
        previewStatus: 'PROCESSING',
      });
      const before = await snapshotFilesDb();

      const res = await api.get(`/files/${file.id}/preview`);

      expectErrorCode(res, 409, 'Conflict', 'PREVIEW_NOT_READY');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotFilesDb()).toEqual(before);
      expect(storage.signedReads).toEqual([]);
    });
  });

  describe('GET /files/{fileId}/printable', () => {
    it('responde 404 PRINTABLE_NOT_AVAILABLE para un modelo 3D listo que no tiene imprimible', async () => {
      const file = await createFile({
        quoteRequestId: requestId,
        uploadedByUserId: api.userId,
        documentType: 'MODEL_3D',
        extension: 'step',
        previewFormat: 'GLB',
      });
      const before = await snapshotFilesDb();

      const res = await api.get(`/files/${file.id}/printable`);
      const resource = await api.get(`/files/${file.id}`);

      expectErrorCode(res, 404, 'Not Found', 'PRINTABLE_NOT_AVAILABLE');
      expect(res.body.details).toBeUndefined();
      expect(expectData(resource, 200)).toMatchObject({ category: 'THREE_D', status: 'READY', hasPrintable: false });
      expect(await snapshotFilesDb()).toEqual(before);
    });
  });
});
