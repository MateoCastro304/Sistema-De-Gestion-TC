import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aFileBody } from '../../shared/factories/file.factory';
import {
  clearQuotingTables,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const THIRTY_MINUTES = 30 * 60 * 1000;
const CLOCK_TOLERANCE = 5000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const detail = (field: string) => ({ field, message: expect.any(String) });

describe('Subida de documentación de una solicitud', () => {
  let app: INestApplication;
  let api: Api;
  let requestId: number;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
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

  const documentsUrl = (id: number = requestId) => `/quotation-requests/${id}/documents`;

  describe('POST /quotation-requests/{requestId}/documents', () => {
    it.each([
      ['MODEL_3D', 'P-4501 Camisa bomba.step', 'application/step', 'step', 'THREE_D'],
      ['PATTERN_PHOTO', 'pieza patrón.jpg', 'image/jpeg', 'jpg', 'IMAGE'],
    ])(
      'registra un archivo %s en PROCESSING y devuelve la URL de subida',
      async (type, fileName, mimeType, extension, category) => {
        const sentAt = Date.now();

        const res = await api.post(documentsUrl()).send({ type, fileName, mimeType, sizeBytes: 3993600 });

        const body = expectData(res, 201);
        expect(Object.keys(body).sort()).toEqual(['file', 'upload']);
        expect(body.file).toEqual({
          id: expect.stringMatching(UUID),
          type,
          category,
          fileName,
          extension,
          sizeBytes: 3993600,
          status: 'PROCESSING',
          thumbnailUrl: null,
          hasPrintable: false,
          partId: null,
        });
        const saved = await getPrisma().file.findUniqueOrThrow({ where: { id: body.file.id } });
        expect(saved).toMatchObject({
          originalName: fileName,
          extension,
          mimeType,
          sizeBytes: BigInt(3993600),
          documentType: type,
          entityType: 'QUOTE_REQUEST',
          entityId: requestId,
          uploadedByUserId: api.userId,
          uploadConfirmedAt: null,
        });
        expect(body.upload).toEqual({
          method: 'PUT',
          url: storage.uploadUrl(saved.s3Key),
          headers: { 'Content-Type': mimeType },
          expiresAt: expect.any(String),
        });
        const expiresAt = Date.parse(body.upload.expiresAt);
        expect(expiresAt).toBeGreaterThanOrEqual(sentAt + THIRTY_MINUTES - CLOCK_TOLERANCE);
        expect(expiresAt).toBeLessThanOrEqual(Date.now() + THIRTY_MINUTES + CLOCK_TOLERANCE);
      },
    );

    it('no muestra en el detalle el archivo sin confirmar', async () => {
      expectData(await api.post(documentsUrl()).send(aFileBody()), 201);

      const res = await api.get(`/quotation-requests/${requestId}`);

      expect(expectData(res, 200).documents).toEqual([]);
      expect(await getPrisma().file.count()).toBe(1);
    });

    it('responde 404 si la solicitud no existe', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl(999999)).send(aFileBody());

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_REQUEST_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('validación de los datos del archivo', () => {
    it('rechaza una extensión que no es del grupo, sin registrar el archivo', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aFileBody({ fileName: 'plano.doc' }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('fileName')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('rutas y orden de evaluación', () => {
    it('responde INVALID_PATH_PARAMETER en la confirmación con un fileId que no es UUID', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.post(`${documentsUrl()}/123/confirm`).send({});

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('valida los datos del archivo antes de buscar la solicitud', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl(999999)).send(aFileBody({ fileName: 'plano.doc' }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('fileName')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('reintento tras un archivo rechazado', () => {
    it('admite un archivo válido después del rechazo', async () => {
      const rejected = await api.post(documentsUrl()).send(aFileBody({ fileName: 'plano.doc' }));

      const res = await api.post(documentsUrl()).send(aFileBody({ fileName: 'plano.dwg' }));

      expect(rejected.status).toBe(400);
      const body = expectData(res, 201);
      expect(Object.keys(body).sort()).toEqual(['file', 'upload']);
      const saved = await getPrisma().file.findMany();
      expect(saved.map((file) => file.id)).toEqual([body.file.id]);
    });
  });
});
