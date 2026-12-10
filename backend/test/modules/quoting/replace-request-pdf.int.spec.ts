import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aFileBody, ageFile } from '../../shared/factories/file.factory';
import {
  clearQuotingTables,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const SIZE = 245760;
const MINUTE = 60 * 1000;

const detail = (field: string) => ({ field, message: expect.any(String) });
const aRequestPdfBody = () => aFileBody({ type: 'REQUEST_PDF', fileName: 'Pedido 4512.pdf', sizeBytes: SIZE });

describe('Reemplazo del PDF de la solicitud pendiente de confirmar', () => {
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

  const documentsUrl = () => `/quotation-requests/${requestId}/documents`;
  const confirmUrl = (fileId: string) => `${documentsUrl()}/${fileId}/confirm`;

  /** Un PDF de la solicitud pedido hace `age` milisegundos y sin confirmar. */
  async function aPendingPdf(age: number) {
    const res = await api.post(documentsUrl()).send(aRequestPdfBody());
    const { file } = expectData(res, 201);
    await ageFile(file.id, age);
    return getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
  }

  describe('POST /quotation-requests/{requestId}/documents con REQUEST_PDF', () => {
    it('reemplaza el pendiente con la URL vencida cuyo original no llegó', async () => {
      const previous = await aPendingPdf(31 * MINUTE);

      const res = await api.post(documentsUrl()).send(aRequestPdfBody());
      const confirmation = await api.post(confirmUrl(previous.id));

      const body = expectData(res, 201);
      expect(Object.keys(body).sort()).toEqual(['file', 'upload']);
      expect(body.file.id).not.toBe(previous.id);
      const saved = await getPrisma().file.findMany();
      expect(saved.map((file) => file.id)).toEqual([body.file.id]);
      expect(body.upload.url).toBe(storage.uploadUrl(saved[0].s3Key));
      expectErrorCode(confirmation, 404, 'Not Found', 'FILE_NOT_FOUND');
    });

    it('conserva el pendiente con la URL vencida cuyo original llegó bien, y se puede confirmar', async () => {
      const previous = await aPendingPdf(31 * MINUTE);
      storage.upload(previous.s3Key, SIZE);
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aRequestPdfBody());

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('type')]);
      expect(await snapshotQuotingDb()).toEqual(before);
      expect(storage.hasUpload(previous.s3Key)).toBe(true);
      const confirmation = await api.post(confirmUrl(previous.id));
      expect(expectData(confirmation, 200)).toMatchObject({ id: previous.id, type: 'REQUEST_PDF' });
    });

    it('mantiene el límite de un PDF mientras la URL del pendiente está vigente', async () => {
      const previous = await aPendingPdf(20 * MINUTE);
      const before = await snapshotQuotingDb();

      const res = await api.post(documentsUrl()).send(aRequestPdfBody());

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('type')]);
      expect(await snapshotQuotingDb()).toEqual(before);
      storage.upload(previous.s3Key, SIZE);
      const confirmation = await api.post(confirmUrl(previous.id));
      expect(expectData(confirmation, 200)).toMatchObject({ id: previous.id, type: 'REQUEST_PDF' });
    });

    it.each([
      ['otro tamaño', SIZE + 1],
      ['más de 50 MB', 52_428_801],
    ])('descarta y reemplaza el pendiente vencido cuyo original llegó con %s', async (_name, uploadedSize) => {
      const previous = await aPendingPdf(31 * MINUTE);
      storage.upload(previous.s3Key, uploadedSize);

      const res = await api.post(documentsUrl()).send(aRequestPdfBody());
      const confirmation = await api.post(confirmUrl(previous.id));

      const body = expectData(res, 201);
      expect(body.file.id).not.toBe(previous.id);
      const saved = await getPrisma().file.findMany();
      expect(saved.map((file) => file.id)).toEqual([body.file.id]);
      expect(storage.deletedUploads).toContain(previous.s3Key);
      expect(storage.hasUpload(previous.s3Key)).toBe(false);
      expectErrorCode(confirmation, 404, 'Not Found', 'FILE_NOT_FOUND');
    });

    it('ante dos pedidos simultáneos registra uno solo', async () => {
      const responses = await Promise.all([
        api.post(documentsUrl()).send(aRequestPdfBody()),
        api.post(documentsUrl()).send(aRequestPdfBody()),
      ]);

      const [accepted, rejected] = [...responses].sort((a, b) => a.status - b.status);
      const body = expectData(accepted, 201);
      expectErrorCode(rejected, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('type')]);
      const saved = await getPrisma().file.findMany({ where: { documentType: 'REQUEST_PDF' } });
      expect(saved.map((file) => file.id)).toEqual([body.file.id]);
    });
  });
});
