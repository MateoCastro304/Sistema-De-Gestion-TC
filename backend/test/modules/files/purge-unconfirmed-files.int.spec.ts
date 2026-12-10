import { INestApplication } from '@nestjs/common';

import { PurgeUnconfirmedFiles } from '../../../src/subsystems/files/core/application/use-cases/purge-unconfirmed-files.use-case';
import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aFileBody, ageFile } from '../../shared/factories/file.factory';
import { clearQuotingTables, createQuotationRequest } from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const SIZE = 245760;
const HOUR = 60 * 60 * 1000;

describe('Limpieza de subidas sin confirmar', () => {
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
  const purge = () => app.get(PurgeUnconfirmedFiles).execute();

  /** Pide la subida y simula que el original llegó al almacenamiento. */
  async function uploadedFile(overrides: Record<string, unknown> = {}) {
    const res = await api.post(documentsUrl()).send(aFileBody(overrides));
    const { file } = expectData(res, 201);
    const saved = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
    storage.upload(saved.s3Key, SIZE);
    return saved;
  }

  describe('PurgeUnconfirmedFiles', () => {
    it.each([
      ['24 horas', 24 * HOUR],
      ['más de 24 horas', 25 * HOUR],
    ])('elimina el registro y el original de una subida sin confirmar de %s', async (_name, age) => {
      const file = await uploadedFile();
      await ageFile(file.id, age);

      const result = await purge();

      expect(result).toEqual({ purged: 1, failed: 0 });
      expect(await getPrisma().file.count()).toBe(0);
      expect(storage.deletedUploads).toContain(file.s3Key);
      expect(storage.hasUpload(file.s3Key)).toBe(false);
      const res = await api.get(`/quotation-requests/${requestId}`);
      expect(expectData(res, 200).documents).toEqual([]);
    });

    it('elimina solo lo vencido sin confirmar y no cambia la solicitud', async () => {
      const confirmed = await uploadedFile();
      expectData(await api.post(confirmUrl(confirmed.id)), 200);
      await ageFile(confirmed.id, 48 * HOUR);
      const expired = await uploadedFile();
      await ageFile(expired.id, 25 * HOUR);
      const recent = await uploadedFile();
      await ageFile(recent.id, 23 * HOUR);
      const confirmedBefore = await getPrisma().file.findUniqueOrThrow({ where: { id: confirmed.id } });
      const requestBefore = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: requestId } });

      const result = await purge();

      expect(result).toEqual({ purged: 1, failed: 0 });
      const remaining = await getPrisma().file.findMany();
      expect(remaining.map((file) => file.id).sort()).toEqual([confirmed.id, recent.id].sort());
      expect(await getPrisma().file.findUniqueOrThrow({ where: { id: confirmed.id } })).toEqual(confirmedBefore);
      expect(storage.keptKeys()).toEqual([confirmedBefore.s3Key]);
      expect(storage.hasUpload(expired.s3Key)).toBe(false);
      expect(storage.hasUpload(recent.s3Key)).toBe(true);
      expect(await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: requestId } })).toEqual(requestBefore);
      const one = await api.get(`/quotation-requests/${requestId}`);
      expect(expectData(one, 200).documents.map((file: { id: string }) => file.id)).toEqual([confirmed.id]);
      const list = await api.get('/quotation-requests');
      expect(expectData(list, 200).items[0].documentCounts).toEqual({
        REQUEST_PDF: 0,
        DRAWING: 1,
        PATTERN_PHOTO: 0,
        MODEL_3D: 0,
      });
    });

    it('deja sin efecto la confirmación del eliminado y admite subirlo de nuevo', async () => {
      const file = await uploadedFile();
      await ageFile(file.id, 25 * HOUR);
      await purge();

      const gone = await api.post(confirmUrl(file.id));

      expectErrorCode(gone, 404, 'Not Found', 'FILE_NOT_FOUND');
      expect(await getPrisma().file.count()).toBe(0);
      const again = await uploadedFile();
      expect(again.id).not.toBe(file.id);
      const confirmation = await api.post(confirmUrl(again.id));
      expect(expectData(confirmation, 200).id).toBe(again.id);
    });

    it('libera el lugar del PDF de la solicitud', async () => {
      const pdf = { type: 'REQUEST_PDF', fileName: 'Pedido 4512.pdf' };
      const file = await uploadedFile(pdf);
      await ageFile(file.id, 25 * HOUR);

      const result = await purge();
      const res = await api.post(documentsUrl()).send(aFileBody(pdf));

      expect(result).toEqual({ purged: 1, failed: 0 });
      const body = expectData(res, 201);
      const saved = await getPrisma().file.findMany();
      expect(saved.map((row) => row.id)).toEqual([body.file.id]);
    });
  });
});
