import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFile, snapshotFilesDb } from '../../shared/factories/file.factory';
import { createQuotationRequest } from '../../shared/factories/quotation-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const DOWNLOAD_KEYS = ['expiresAt', 'fileId', 'fileName', 'url'];
const FIVE_MINUTES = 5 * 60 * 1000;
const CLOCK_TOLERANCE = 5000;
const UNKNOWN_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';

describe('GET /files/{fileId}/download', () => {
  let app: INestApplication;
  let api: Api;
  let withoutAccess: Api;
  let requestId: number;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
    withoutAccess = await signInAs(app, 'AT');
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

  describe('descarga concedida', () => {
    it('entrega el original con su nombre, vence en 5 minutos y deja la auditoría', async () => {
      const file = await createFile({
        quoteRequestId: requestId,
        uploadedByUserId: api.userId,
        originalName: 'Eje transmisión.dwg',
        extension: 'dwg',
      });
      const filesBefore = await getPrisma().file.findMany();
      const sentAt = Date.now();

      const res = await api.get(`/files/${file.id}/download`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(DOWNLOAD_KEYS);
      expect(body).toEqual({
        fileId: file.id,
        fileName: 'Eje transmisión.dwg',
        url: `https://files.test/${file.s3Key}`,
        expiresAt: expect.any(String),
      });
      expect(Math.abs(Date.parse(body.expiresAt) - (sentAt + FIVE_MINUTES))).toBeLessThanOrEqual(CLOCK_TOLERANCE);
      expect(storage.signedDownloads).toEqual([
        { key: file.s3Key, ttlSeconds: FIVE_MINUTES / 1000, fileName: 'Eje transmisión.dwg' },
      ]);
      const downloads = await getPrisma().fileDownload.findMany();
      expect(downloads).toHaveLength(1);
      expect(downloads[0]).toMatchObject({ fileId: file.id, userId: api.userId });
      expect(downloads[0].downloadedAt).toBeInstanceOf(Date);
      expect(await getPrisma().file.findMany()).toEqual(filesBefore);
    });
  });

  describe('descarga no concedida', () => {
    it.each([
      [
        'el fileId está mal formado',
        400,
        'Bad Request',
        'INVALID_PATH_PARAMETER',
        [{ field: 'fileId', message: expect.any(String) }],
        'no-es-un-uuid',
        true,
      ],
      ['el pedido no trae sesión', 401, 'Unauthorized', 'UNAUTHENTICATED', undefined, 'existente', false],
      ['el archivo no existe', 404, 'Not Found', 'FILE_NOT_FOUND', undefined, UNKNOWN_FILE_ID, true],
      ['el rol no tiene acceso a archivos', 404, 'Not Found', 'FILE_NOT_FOUND', undefined, 'existente', 'AT'],
    ])('no deja auditoría si %s', async (_name, status, errorName, code, details, fileId, session) => {
      const file = await createFile({ quoteRequestId: requestId, uploadedByUserId: api.userId });
      const url = `/files/${fileId === 'existente' ? file.id : fileId}/download`;
      const before = await snapshotFilesDb();

      let res: request.Response;
      if (session === false) res = await request(app.getHttpServer()).get(url);
      else if (session === 'AT') res = await withoutAccess.get(url);
      else res = await api.get(url);

      expectErrorCode(res, status, errorName, code);
      expect(res.body.details).toEqual(details);
      expect(await snapshotFilesDb()).toEqual(before);
      expect(await getPrisma().fileDownload.count()).toBe(0);
      expect(storage.signedDownloads).toEqual([]);
    });
  });
});
