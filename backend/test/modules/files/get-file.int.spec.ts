import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFile, createRequestFile, snapshotFilesDb } from '../../shared/factories/file.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';
import { createQuotationRequest } from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const RESOURCE_KEYS = [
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
];
const UNKNOWN_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';
const ONE_HOUR_SECONDS = 3600;

type Ids = { confirmed: string; unconfirmed: string };

/** Los cuatro `GET` de un archivo. */
const fileUrls = (fileId: string) => [
  `/files/${fileId}`,
  `/files/${fileId}/preview`,
  `/files/${fileId}/printable`,
  `/files/${fileId}/download`,
];

/** La parte del error que identifica a la respuesta (sin `path` ni `timestamp`, que cambian con el pedido). */
const identity = (res: request.Response) => ({
  statusCode: res.body.statusCode,
  error: res.body.error,
  code: res.body.code,
  details: res.body.details,
});

describe('GET /files/{fileId}', () => {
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

  describe('recurso archivo', () => {
    it('devuelve el recurso con sus 10 claves', async () => {
      const file = await createFile({
        quoteRequestId: requestId,
        uploadedByUserId: api.userId,
        originalName: 'EDA-PL-1043 Eje.PDF',
      });
      const before = await snapshotFilesDb();

      const res = await api.get(`/files/${file.id}`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(RESOURCE_KEYS);
      expect(body).toEqual({
        id: file.id,
        type: 'DRAWING',
        category: 'TWO_D',
        fileName: 'EDA-PL-1043 Eje.PDF',
        extension: 'pdf',
        sizeBytes: 972800,
        status: 'READY',
        thumbnailUrl: `https://files.test/${file.thumbnailKey}`,
        hasPrintable: false,
        partId: null,
      });
      expect(storage.signedReads).toEqual([{ key: file.thumbnailKey, ttlSeconds: ONE_HOUR_SECONDS }]);
      expect(await snapshotFilesDb()).toEqual(before);
    });

    it('deja el partId en null cuando se elimina la pieza con su único ítem', async () => {
      const ec = await signInAs(app, 'EC');
      const refs: ItemRefs = await createItemRefs();
      const { factory, quote, quoteRequest } = await createQuotationContext(ec.userId);
      const part = await createPart({ factoryId: factory.id, createdByUserId: ec.userId, drawingNumber: 'P-450' });
      const file = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: ec.userId, partId: part.id });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs, fileIds: [file.id] });
      const linked = await ec.get(`/files/${file.id}`);

      const removed = await ec.delete(`/quotations/${quote.id}/items/${item.id}`);
      const res = await ec.get(`/files/${file.id}`);

      expect(expectData(linked, 200).partId).toBe(part.id);
      expectNoContent(removed);
      expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(0);
      expect(expectData(res, 200).partId).toBeNull();
      expect((await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } })).partId).toBeNull();
    });
  });

  describe('acceso por rol', () => {
    it.each([
      ['ERP', true],
      ['EC', true],
      ['AT', false],
      ['ER', false],
      ['AS', false],
    ])('con la sesión de %s, el acceso a los cuatro GET es %s', async (role, allowed) => {
      const apis = await signInEachRole(app, [role]);
      const file = await createFile({ quoteRequestId: requestId, uploadedByUserId: api.userId });
      const before = await snapshotFilesDb();

      const responses: request.Response[] = [];
      for (const url of fileUrls(file.id)) responses.push(await apis[role].get(url));

      if (allowed) {
        const [resource, preview, printable, download] = responses;
        expectData(resource, 200);
        expectData(preview, 200);
        expectErrorCode(printable, 404, 'Not Found', 'PRINTABLE_NOT_AVAILABLE');
        expectData(download, 200);
        const after = await snapshotFilesDb();
        expect(after.files).toEqual(before.files);
        expect(after.downloads).toHaveLength(1);
        expect(after.downloads[0]).toMatchObject({ fileId: file.id, userId: apis[role].userId });
      } else {
        const unknownResponses: request.Response[] = [];
        for (const url of fileUrls(UNKNOWN_FILE_ID)) unknownResponses.push(await apis[role].get(url));
        responses.forEach((res, index) => {
          expectErrorCode(res, 404, 'Not Found', 'FILE_NOT_FOUND');
          expect(res.body.details).toBeUndefined();
          expect(identity(res)).toEqual(identity(unknownResponses[index]));
        });
        expect(await snapshotFilesDb()).toEqual(before);
      }
    });
  });

  describe('errores comunes de los cuatro GET', () => {
    it.each([
      [
        'un fileId que no es UUID',
        400,
        'Bad Request',
        'INVALID_PATH_PARAMETER',
        [{ field: 'fileId', message: expect.any(String) }],
        (_ids: Ids) => 'no-es-un-uuid',
        true,
      ],
      ['un fileId inexistente', 404, 'Not Found', 'FILE_NOT_FOUND', undefined, (_ids: Ids) => UNKNOWN_FILE_ID, true],
      [
        'un archivo cuya subida no se confirmó',
        404,
        'Not Found',
        'FILE_NOT_FOUND',
        undefined,
        (ids: Ids) => ids.unconfirmed,
        true,
      ],
      ['un pedido sin sesión', 401, 'Unauthorized', 'UNAUTHENTICATED', undefined, (ids: Ids) => ids.confirmed, false],
    ])('responde según el contrato ante %s', async (_name, status, errorName, code, details, pickId, withSession) => {
      const confirmed = await createFile({ quoteRequestId: requestId, uploadedByUserId: api.userId });
      const unconfirmed = await createRequestFile({
        requestId,
        userId: api.userId,
        confirmed: false,
        fileName: 'plano-sin-confirmar.pdf',
      });
      const before = await snapshotFilesDb();

      for (const url of fileUrls(pickId({ confirmed: confirmed.id, unconfirmed: unconfirmed.id }))) {
        const res = withSession ? await api.get(url) : await request(app.getHttpServer()).get(url);

        expectErrorCode(res, status, errorName, code);
        expect(res.body.details).toEqual(details);
      }
      expect(await snapshotFilesDb()).toEqual(before);
    });
  });
});
