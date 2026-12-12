import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aFileBody, createRequestFile } from '../../shared/factories/file.factory';
import {
  clearQuotingTables,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const ROLES_THAT_CANNOT_UPLOAD = ['EC', 'AT', 'JT', 'ER', 'AS'];
const SOME_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';
const THIRTY_MINUTES = 30 * 60 * 1000;
const CLOCK_TOLERANCE = 5000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const detail = (field: string) => ({ field, message: expect.any(String) });

describe('Subida de documentación de una solicitud', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;
  let requestId: number;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ROLES_THAT_CANNOT_UPLOAD);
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

  const documentsUrl = (id: number | string = requestId) => `/quotation-requests/${id}/documents`;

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

    it.each([0, -1])('rechaza un tamaño de %i bytes', async (sizeBytes) => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aFileBody({ sizeBytes }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('sizeBytes')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['vacío', ''],
      ['de 256 caracteres', `${'a'.repeat(252)}.pdf`],
    ])('rechaza un nombre de archivo %s', async (_name, fileName) => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aFileBody({ fileName }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('fileName')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each(['type', 'fileName', 'mimeType', 'sizeBytes'])('rechaza un pedido sin %s', async (field) => {
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aFileBody({ [field]: undefined }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail(field)]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('rutas, permisos y orden de evaluación', () => {
    it.each([
      ['la subida con un requestId no entero', () => documentsUrl('abc'), aFileBody()],
      ['la subida con un requestId no entero y datos inválidos', () => documentsUrl('abc'), {}],
      ['la confirmación con un requestId no entero', () => `${documentsUrl('abc')}/${SOME_FILE_ID}/confirm`, {}],
      ['la confirmación con un fileId que no es UUID', () => `${documentsUrl()}/123/confirm`, {}],
    ])('responde INVALID_PATH_PARAMETER en %s', async (_name, url, body) => {
      const before = await snapshotQuotingDb();

      const res = await api.post(url()).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each(ROLES_THAT_CANNOT_UPLOAD)('responde 403 con la sesión de %s al subir y al confirmar', async (role) => {
      const file = await createRequestFile({ requestId, userId: api.userId, confirmed: false });
      storage.upload(file.s3Key, 245760);
      const before = await snapshotQuotingDb();

      const upload = await others[role].post(documentsUrl()).send(aFileBody());
      const confirmation = await others[role].post(`${documentsUrl()}/${file.id}/confirm`);

      expectErrorCode(upload, 403, 'Forbidden', 'FORBIDDEN');
      expectErrorCode(confirmation, 403, 'Forbidden', 'FORBIDDEN');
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
    it.each([
      ['el formato', { fileName: 'plano.doc' }, 'fileName'],
      ['el tamaño', { fileName: 'brida.step', type: 'MODEL_3D', sizeBytes: 52_428_801 }, 'sizeBytes'],
    ])('deja la solicitud en PENDING y sin el archivo rechazado por %s', async (_name, overrides, field) => {
      const before = await snapshotQuotingDb();

      const rejected = await api.post(documentsUrl()).send(aFileBody(overrides));
      const res = await api.get(`/quotation-requests/${requestId}`);

      expectErrorCode(rejected, 400, 'Bad Request', 'VALIDATION_ERROR', [detail(field)]);
      expect(expectData(res, 200)).toMatchObject({ status: 'PENDING', documents: [] });
      expect(await snapshotQuotingDb()).toEqual(before);
    });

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
