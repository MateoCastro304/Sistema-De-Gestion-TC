import { INestApplication } from '@nestjs/common';
import type { Response } from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aFileBody } from '../../shared/factories/file.factory';
import {
  clearQuotingTables,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage, KEPT_BUCKET } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const SIZE = 245760;
const UNKNOWN_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';
const LOCK_WAIT_LIMIT = 10_000;

const resourceOf = (id: string) => ({
  id,
  type: 'DRAWING',
  category: 'TWO_D',
  fileName: 'EDA-PL-1043 Eje.pdf',
  extension: 'pdf',
  sizeBytes: SIZE,
  status: 'PROCESSING',
  thumbnailUrl: null,
  hasPrintable: false,
  partId: null,
});

const keptKeyOf = (fileId: string) => new RegExp(`^files/${fileId}/[^/]+/original$`);

const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);

/** Espera, con un máximo, a que haya `expected` sesiones detenidas en un bloqueo al ejecutar un UPDATE de `file`. */
async function waitForLockedSessions(expected: number): Promise<void> {
  const deadline = Date.now() + LOCK_WAIT_LIMIT;
  let waiting = 0;
  while (Date.now() < deadline) {
    const rows = await getPrisma().$queryRaw<{ waiting: number }[]>`
      SELECT count(*)::int AS waiting FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'
        AND query ILIKE 'UPDATE %"file" SET %'`;
    waiting = rows[0].waiting;
    if (waiting >= expected) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(
    `Se esperaban ${expected} UPDATE de file bloqueados en PostgreSQL y hubo ${waiting}: ` +
      'las confirmaciones no llegaron a competir por la escritura del archivo.',
  );
}

describe('Confirmación de la documentación subida', () => {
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
  const confirmUrl = (fileId: string, id: number = requestId) => `${documentsUrl(id)}/${fileId}/confirm`;

  /** Pide la subida por la API y devuelve el registro que quedó sin confirmar. */
  async function requestUpload(overrides: Record<string, unknown> = {}, id: number = requestId) {
    const res = await api.post(documentsUrl(id)).send(aFileBody(overrides));
    const { file } = expectData(res, 201);
    return getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
  }

  /** Pide la subida y simula que el cliente subió el original. */
  async function uploadedFile(overrides: Record<string, unknown> = {}) {
    const file = await requestUpload(overrides);
    storage.upload(file.s3Key, Number(file.sizeBytes));
    return file;
  }

  describe('POST /quotation-requests/{requestId}/documents/{fileId}/confirm', () => {
    it('confirma el archivo y lo agrega a la documentación', async () => {
      const file = await uploadedFile();

      const res = await api.post(confirmUrl(file.id));
      const detailRes = await api.get(`/quotation-requests/${requestId}`);

      expect(expectData(res, 200)).toEqual(resourceOf(file.id));
      expect(expectData(detailRes, 200).documents).toEqual([resourceOf(file.id)]);
      const saved = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(saved.uploadConfirmedAt).not.toBeNull();
      expect(storage.keptKeys()).toEqual([saved.s3Key]);
    });

    it('responde lo mismo al confirmar dos veces, sin volver a escribir', async () => {
      const file = await uploadedFile();
      const first = await api.post(confirmUrl(file.id));
      const afterFirst = await snapshotQuotingDb();

      const second = await api.post(confirmUrl(file.id));

      expect(expectData(second, 200)).toEqual(expectData(first, 200));
      expect(await snapshotQuotingDb()).toEqual(afterFirst);
      expect(storage.keptKeys()).toEqual([afterFirst.files[0].s3Key]);
    });

    it('deja en la documentación todos los archivos confirmados de la solicitud', async () => {
      const documents = [
        { type: 'REQUEST_PDF', fileName: 'Pedido 4512.pdf' },
        { type: 'DRAWING', fileName: 'eje.dwg' },
        { type: 'DRAWING', fileName: 'eje.dxf' },
        { type: 'PATTERN_PHOTO', fileName: 'patron.png' },
        { type: 'MODEL_3D', fileName: 'eje.step' },
      ];
      const confirmed: { id: string }[] = [];

      for (const document of documents) {
        const file = await uploadedFile(document);
        confirmed.push(expectData(await api.post(confirmUrl(file.id)), 200));
      }
      const res = await api.get(`/quotation-requests/${requestId}`);

      expect([...expectData(res, 200).documents].sort(byId)).toEqual([...confirmed].sort(byId));
      expect(await getPrisma().file.count({ where: { uploadConfirmedAt: { not: null } } })).toBe(documents.length);
    });
  });

  describe('rechazos', () => {
    it('responde 409 si el original no está subido', async () => {
      const file = await requestUpload();
      const before = await snapshotQuotingDb();

      const res = await api.post(confirmUrl(file.id));

      expectErrorCode(res, 409, 'Conflict', 'FILE_NOT_UPLOADED');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['no coincide con el declarado', SIZE + 1],
      ['supera los 50 MB', 52_428_801],
    ])('descarta el archivo si el tamaño subido %s', async (_name, uploadedSize) => {
      const file = await requestUpload();
      storage.upload(file.s3Key, uploadedSize);
      const before = await snapshotQuotingDb();

      const res = await api.post(confirmUrl(file.id));

      expectErrorCode(res, 422, 'Unprocessable Content', 'FILE_SIZE_MISMATCH');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual({ ...before, files: [] });
      expect(storage.deletedUploads).toContain(file.s3Key);
      expect(storage.hasUpload(file.s3Key)).toBe(false);
      expect(storage.keptKeys()).toEqual([]);
    });

    it.each([
      ['es de otra solicitud', true],
      ['no existe', false],
    ])('responde 404 si el archivo %s', async (_name, belongsToAnotherRequest) => {
      let fileId = UNKNOWN_FILE_ID;
      if (belongsToAnotherRequest) {
        const other = await createQuotationRequest({ userId: api.userId });
        const file = await requestUpload({}, other.id);
        storage.upload(file.s3Key, SIZE);
        fileId = file.id;
      }
      const before = await snapshotQuotingDb();

      const res = await api.post(confirmUrl(fileId));

      expectErrorCode(res, 404, 'Not Found', 'FILE_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 si la solicitud no existe', async () => {
      const file = await uploadedFile();
      const before = await snapshotQuotingDb();

      const res = await api.post(confirmUrl(file.id, 999999));

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_REQUEST_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('reintento', () => {
    it.each([
      ['no se subió', null, 409, 'Conflict', 'FILE_NOT_UPLOADED'],
      ['se subió con otro tamaño', SIZE + 1, 422, 'Unprocessable Content', 'FILE_SIZE_MISMATCH'],
    ])(
      'deja la solicitud en PENDING y admite otra subida si el original %s',
      async (_name, uploadedSize, status, errorName, code) => {
        const file = await requestUpload();
        if (uploadedSize !== null) storage.upload(file.s3Key, uploadedSize);

        const failed = await api.post(confirmUrl(file.id));
        const detailRes = await api.get(`/quotation-requests/${requestId}`);
        const retry = await api.post(documentsUrl()).send(aFileBody());

        expectErrorCode(failed, status, errorName, code);
        expect(expectData(detailRes, 200)).toMatchObject({ status: 'PENDING', documents: [] });
        const body = expectData(retry, 201);
        expect(body.file.id).not.toBe(file.id);
        expect(await getPrisma().file.count({ where: { id: body.file.id } })).toBe(1);
      },
    );

    it('confirma el mismo registro si el original se sube después del 409', async () => {
      const file = await requestUpload();
      const failed = await api.post(confirmUrl(file.id));
      storage.upload(file.s3Key, SIZE);

      const res = await api.post(confirmUrl(file.id));

      expectErrorCode(failed, 409, 'Conflict', 'FILE_NOT_UPLOADED');
      expect(expectData(res, 200)).toEqual(resourceOf(file.id));
      const saved = await getPrisma().file.findMany();
      expect(saved.map((row) => row.id)).toEqual([file.id]);
      expect(saved[0].uploadConfirmedAt).not.toBeNull();
    });
  });

  describe('archivo descartado y solicitud cerrada', () => {
    it('elimina el registro y el original si el tamaño no coincide, y el archivo deja de existir', async () => {
      const file = await requestUpload();
      storage.upload(file.s3Key, SIZE + 1);

      const res = await api.post(confirmUrl(file.id));
      const read = await api.get(`/files/${file.id}`);
      const again = await api.post(confirmUrl(file.id));

      expectErrorCode(res, 422, 'Unprocessable Content', 'FILE_SIZE_MISMATCH');
      expect(storage.hasUpload(file.s3Key)).toBe(false);
      expect(storage.keptKeys()).toEqual([]);
      expectErrorCode(read, 404, 'Not Found', 'FILE_NOT_FOUND');
      expectErrorCode(again, 404, 'Not Found', 'FILE_NOT_FOUND');
      expect(await getPrisma().file.count({ where: { id: file.id } })).toBe(0);
    });

    it.each(['CONCLUDED', 'DISMISSED'])(
      'responde 409 QUOTATION_REQUEST_CLOSED si la solicitud pasó a %s y no descarta nada',
      async (requestStatus) => {
        const file = await uploadedFile();
        const closed = await getPrisma().status.findUniqueOrThrow({
          where: { scope_name: { scope: 'QUOTE_REQUEST', name: requestStatus } },
        });
        await getPrisma().quoteRequest.update({ where: { id: requestId }, data: { statusId: closed.id } });
        const before = await snapshotQuotingDb();

        const res = await api.post(confirmUrl(file.id));

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_REQUEST_CLOSED');
        expect(res.body.details).toBeUndefined();
        expect(await snapshotQuotingDb()).toEqual(before);
        expect(storage.hasUpload(file.s3Key)).toBe(true);
        expect(storage.deletedUploads).toEqual([]);
        expect(storage.keptKeys()).toEqual([]);
      },
    );
  });

  describe('confirmaciones simultáneas', () => {
    it('responden 200 las dos, con una sola confirmación y solo la copia que referencia el registro', async () => {
      const file = await uploadedFile();
      const inFlight: Promise<Response[]>[] = [];

      // La fila queda bloqueada hasta que las dos confirmaciones esperan para escribirla.
      try {
        await getPrisma().$transaction(
          async (tx) => {
            await tx.$queryRaw`SELECT id FROM file WHERE id = ${file.id}::uuid FOR UPDATE`;
            inFlight.push(Promise.all([api.post(confirmUrl(file.id)), api.post(confirmUrl(file.id))]));
            await waitForLockedSessions(2);
          },
          { timeout: 20000 },
        );
      } finally {
        // Con el bloqueo ya soltado, ningún pedido queda en vuelo aunque la prueba falle.
        await Promise.allSettled(inFlight);
      }
      const [first, second] = (await Promise.all(inFlight)).flat();

      expect(expectData(first, 200)).toEqual(resourceOf(file.id));
      expect(expectData(second, 200)).toEqual(resourceOf(file.id));
      const saved = await getPrisma().file.findMany();
      expect(saved).toHaveLength(1);
      expect(saved[0].uploadConfirmedAt).not.toBeNull();
      expect(saved[0].s3Bucket).toBe(KEPT_BUCKET);
      expect(saved[0].s3Key).toMatch(keptKeyOf(file.id));
      expect(storage.createdCopies).toHaveLength(2);
      expect(new Set(storage.createdCopies).size).toBe(2);
      expect(storage.keptKeys()).toEqual([saved[0].s3Key]);
      const detailRes = await api.get(`/quotation-requests/${requestId}`);
      expect(expectData(detailRes, 200).documents).toEqual([resourceOf(file.id)]);
    });
  });
});
