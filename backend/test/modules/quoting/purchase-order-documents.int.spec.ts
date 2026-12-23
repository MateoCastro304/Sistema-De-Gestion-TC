import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import {
  clearPurchaseOrderTables,
  createPurchaseOrderDocument,
  createQuotationToAward,
  snapshotPurchaseOrderState,
} from '../../shared/factories/purchase-order.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { clockOverride, MutableClock } from '../../shared/fakes/mutable-clock.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const ROLES_WITHOUT_ERP = ['EC', 'JT', 'AT', 'ER', 'AS'];
const SIZE = 184320;
const MAX_SIZE = 52_428_800;
const THIRTY_MINUTES = 30 * 60 * 1000;
const CLOCK_TOLERANCE = 5000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FILE_KEYS = [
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

const aDocumentBody = (overrides: Record<string, unknown> = {}) => ({
  fileName: 'OC 4587 EDASA.pdf',
  mimeType: 'application/pdf',
  sizeBytes: SIZE,
  ...overrides,
});

describe('Documento de la orden de compra', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;
  let refs: ItemRefs;
  let quoteId: number;
  const clock = new MutableClock();
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([clockOverride(clock), { provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ROLES_WITHOUT_ERP);
  });

  afterAll(async () => {
    await clearPurchaseOrderTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    clock.setToday('2026-12-14');
    await clearPurchaseOrderTables();
    refs = await createItemRefs();
    quoteId = (await seed()).quote.id;
  });

  const seed = (options: Partial<Parameters<typeof createQuotationToAward>[0]> = {}) =>
    createQuotationToAward({
      userId: api.userId,
      refs,
      items: [{ quantity: 1, unitPrice: 87300, deliveryDays: 10 }],
      ...options,
    });

  const documentsUrl = (id: number | string = quoteId) => `/quotations/${id}/purchase-order-documents`;
  const confirmUrl = (fileId: string, id: number | string = quoteId) => `${documentsUrl(id)}/${fileId}/confirm`;

  /** Pide la subida por la API y devuelve el registro que quedó sin confirmar. */
  async function requestUpload(overrides: Record<string, unknown> = {}) {
    const res = await api.post(documentsUrl()).send(aDocumentBody(overrides));
    const { file } = expectData(res, 201);
    return getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
  }

  /** Pide la subida y simula que el cliente subió el original. */
  async function uploadedFile(overrides: Record<string, unknown> = {}) {
    const file = await requestUpload(overrides);
    storage.upload(file.s3Key, Number(file.sizeBytes));
    return file;
  }

  describe('POST /quotations/{quotationId}/purchase-order-documents', () => {
    it.each([
      ['un PDF', aDocumentBody(), 'pdf', 'TWO_D'],
      [
        'un XLSX',
        aDocumentBody({ fileName: 'OC 4587.xlsx', mimeType: XLSX_MIME }),
        'xlsx',
        'OTHER',
      ],
    ])('registra %s asociado a la cotización y devuelve la URL de subida', async (_name, body, extension, category) => {
      const sentAt = Date.now();

      const res = await api.post(documentsUrl()).send(body);

      const created = expectData(res, 201);
      expect(Object.keys(created).sort()).toEqual(['file', 'upload']);
      expect(Object.keys(created.file).sort()).toEqual(FILE_KEYS);
      expect(created.file).toMatchObject({
        id: expect.stringMatching(UUID),
        type: 'PURCHASE_ORDER',
        category,
        fileName: body.fileName,
        extension,
        sizeBytes: SIZE,
        thumbnailUrl: null,
        hasPrintable: false,
        partId: null,
      });
      const saved = await getPrisma().file.findUniqueOrThrow({ where: { id: created.file.id } });
      expect(saved).toMatchObject({
        originalName: body.fileName,
        extension,
        sizeBytes: BigInt(SIZE),
        documentType: 'PURCHASE_ORDER',
        entityType: 'QUOTE',
        entityId: quoteId,
        uploadedByUserId: api.userId,
        uploadConfirmedAt: null,
      });
      expect(created.upload).toEqual({
        method: 'PUT',
        url: storage.uploadUrl(saved.s3Key),
        headers: { 'Content-Type': body.mimeType },
        expiresAt: expect.any(String),
      });
      const expiresAt = Date.parse(created.upload.expiresAt);
      expect(expiresAt).toBeGreaterThanOrEqual(sentAt + THIRTY_MINUTES - CLOCK_TOLERANCE);
      expect(expiresAt).toBeLessThanOrEqual(Date.now() + THIRTY_MINUTES + CLOCK_TOLERANCE);
    });

    it('no muestra el documento en la cotización mientras ninguna orden de compra lo use', async () => {
      expectData(await api.post(documentsUrl()).send(aDocumentBody()), 201);

      const res = await api.get(`/quotations/${quoteId}`);

      expect(expectData(res, 200).purchaseOrder).toBeNull();
      expect(await getPrisma().purchaseOrder.count()).toBe(0);
    });

    it('crea un archivo por cada pedido sobre la misma cotización', async () => {
      const first = expectData(await api.post(documentsUrl()).send(aDocumentBody()), 201);
      const second = expectData(await api.post(documentsUrl()).send(aDocumentBody({ fileName: 'OC 4588.pdf' })), 201);

      expect(second.file.id).not.toBe(first.file.id);
      const saved = await getPrisma().file.findMany({ where: { entityType: 'QUOTE', entityId: quoteId } });
      expect(saved.map((row) => row.id).sort()).toEqual([first.file.id, second.file.id].sort());
    });

    it('acepta un archivo de exactamente 50 MB', async () => {
      const res = await api.post(documentsUrl()).send(aDocumentBody({ fileName: 'orden.pdf', sizeBytes: MAX_SIZE }));

      expect(expectData(res, 201).file.sizeBytes).toBe(MAX_SIZE);
      expect(await getPrisma().file.count()).toBe(1);
    });

    it.each<[string, QuotationStatusName, string | undefined, string]>([
      ['adjudicada', 'AWARDED', undefined, 'QUOTATION_NOT_QUOTED'],
      ['vencida', 'EXPIRED', undefined, 'QUOTATION_NOT_QUOTED'],
      ['QUOTED con la oferta vencida por fecha', 'QUOTED', '2026-12-11', 'QUOTATION_EXPIRED'],
    ])('responde 409 con la cotización %s y no crea el archivo', async (_name, status, expiresAt, code) => {
      const { quote } = await seed({ status, ...(expiresAt ? { expiresAt } : {}) });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(documentsUrl(quote.id)).send(aDocumentBody());

      expectErrorCode(res, 409, 'Conflict', code);
      expect(res.body.details).toBeUndefined();
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });

  describe('validación del archivo', () => {
    it.each([
      [
        'una extensión no admitida',
        { fileName: 'orden.doc' },
        [{ field: 'fileName', message: '«orden.doc» no es un formato admitido: subí un PDF, XLSX, JPG o PNG.' }],
      ],
      [
        'más de 50 MB',
        { fileName: 'orden.pdf', sizeBytes: 65_431_142 },
        [{ field: 'sizeBytes', message: '«orden.pdf» pesa 62,4 MB: el máximo es 50 MB.' }],
      ],
    ])('rechaza %s con el details del contrato y no crea el archivo', async (_name, overrides, details) => {
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(documentsUrl()).send(aDocumentBody(overrides));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', details);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each<[string, string, Record<string, unknown>]>([
      ['un tamaño de 0 bytes', 'sizeBytes', { sizeBytes: 0 }],
      ['un nombre vacío', 'fileName', { fileName: '' }],
      ['un nombre de más de 255 caracteres', 'fileName', { fileName: `${'a'.repeat(252)}.pdf` }],
      ['un pedido sin tipo MIME', 'mimeType', { mimeType: undefined }],
      ['un pedido sin tamaño', 'sizeBytes', { sizeBytes: undefined }],
    ])('rechaza %s', async (_name, field, overrides) => {
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(documentsUrl()).send(aDocumentBody(overrides));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      expect(res.body.details.map((detail: { field: string }) => detail.field)).toContain(field);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });

  describe('POST /quotations/{quotationId}/purchase-order-documents/{fileId}/confirm', () => {
    it.each([
      ['un PDF', aDocumentBody(), 'pdf', 'TWO_D', 'PROCESSING'],
      ['un XLSX', aDocumentBody({ fileName: 'OC 4587.xlsx', mimeType: XLSX_MIME }), 'xlsx', 'OTHER', 'NO_PREVIEW'],
    ])('confirma %s subido y devuelve el recurso archivo', async (_name, body, extension, category, status) => {
      const file = await uploadedFile(body);

      const res = await api.post(confirmUrl(file.id));

      expect(expectData(res, 200)).toEqual({
        id: file.id,
        type: 'PURCHASE_ORDER',
        category,
        fileName: body.fileName,
        extension,
        sizeBytes: SIZE,
        status,
        thumbnailUrl: null,
        hasPrintable: false,
        partId: null,
      });
      const saved = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(saved.uploadConfirmedAt).not.toBeNull();
      expect(storage.keptKeys()).toEqual([saved.s3Key]);
    });

    it('responde lo mismo al confirmar dos veces, sin volver a escribir', async () => {
      const file = await uploadedFile();
      const first = await api.post(confirmUrl(file.id));
      const afterFirst = await snapshotPurchaseOrderState();

      const second = await api.post(confirmUrl(file.id));

      expect(expectData(second, 200)).toEqual(expectData(first, 200));
      expect(await snapshotPurchaseOrderState()).toEqual(afterFirst);
    });

    it.each([
      ['es de otra cotización', 'other'],
      ['no es un documento de orden de compra', 'drawing'],
      ['no existe', 'unknown'],
    ])('responde 404 FILE_NOT_FOUND si el archivo %s', async (_name, kind) => {
      let fileId: string = randomUUID();
      if (kind === 'other') {
        const other = await seed();
        const file = await createPurchaseOrderDocument({ quoteId: other.quote.id, userId: api.userId, confirmed: false });
        storage.upload(file.s3Key, SIZE);
        fileId = file.id;
      } else if (kind === 'drawing') {
        const file = await createPurchaseOrderDocument({
          quoteId,
          userId: api.userId,
          confirmed: false,
          documentType: 'DRAWING',
        });
        storage.upload(file.s3Key, SIZE);
        fileId = file.id;
      }
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(confirmUrl(fileId));

      expectErrorCode(res, 404, 'Not Found', 'FILE_NOT_FOUND');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('responde 409 FILE_NOT_UPLOADED si el original no está en el almacenamiento', async () => {
      const file = await requestUpload();
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(confirmUrl(file.id));

      expectErrorCode(res, 409, 'Conflict', 'FILE_NOT_UPLOADED');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each([
      ['no coincide con el declarado', SIZE + 1],
      ['supera los 50 MB', MAX_SIZE + 1],
    ])('responde 422 FILE_SIZE_MISMATCH y descarta el archivo si el tamaño subido %s', async (_name, uploadedSize) => {
      const file = await requestUpload();
      storage.upload(file.s3Key, uploadedSize);
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(confirmUrl(file.id));

      expectErrorCode(res, 422, 'Unprocessable Content', 'FILE_SIZE_MISMATCH');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotPurchaseOrderState()).toEqual({ ...before, files: [] });
      expect(storage.deletedUploads).toContain(file.s3Key);
      expect(storage.keptKeys()).toEqual([]);
    });
  });

  describe('permisos y ruta', () => {
    it.each(ROLES_WITHOUT_ERP)('responde 403 con la sesión de %s al pedir la subida y al confirmar', async (role) => {
      const file = await uploadedFile();
      const before = await snapshotPurchaseOrderState();

      const upload = await others[role].post(documentsUrl()).send(aDocumentBody());
      const confirmation = await others[role].post(confirmUrl(file.id));

      expectErrorCode(upload, 403, 'Forbidden', 'FORBIDDEN');
      expectErrorCode(confirmation, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each([
      ['sin token', undefined],
      ['con un token inválido', 'Bearer not-a-token'],
    ])('responde 401 %s al pedir la subida y al confirmar', async (_name, authorization) => {
      const file = await uploadedFile();
      const before = await snapshotPurchaseOrderState();
      const anonymous = (path: string) => {
        const call = request(app.getHttpServer()).post(path);
        return authorization ? call.set('Authorization', authorization) : call;
      };

      const upload = await anonymous(documentsUrl()).send(aDocumentBody());
      const confirmation = await anonymous(confirmUrl(file.id));

      expectErrorCode(upload, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expectErrorCode(confirmation, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('responde 404 QUOTATION_NOT_FOUND si la cotización no existe, al pedir la subida y al confirmar', async () => {
      const file = await uploadedFile();
      const before = await snapshotPurchaseOrderState();

      const upload = await api.post(documentsUrl(999999)).send(aDocumentBody());
      const confirmation = await api.post(confirmUrl(file.id, 999999));

      expectErrorCode(upload, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expectErrorCode(confirmation, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it.each([
      ['la subida con un quotationId no entero', () => documentsUrl('abc'), aDocumentBody()],
      ['la confirmación con un quotationId no entero', () => confirmUrl(randomUUID(), 'abc'), {}],
      ['la confirmación con un fileId que no es UUID', () => confirmUrl('abc'), {}],
    ])('responde 400 INVALID_PATH_PARAMETER en %s', async (_name, path, body) => {
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(path()).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });
  });
});

/*
 * Escenarios de nivel I de esta HU sin test en este archivo: ninguno.
 * Pendientes hasta nuevo aviso (conjuntos y componentes, HU-14.2): 4, 6a, 6b, 6d y la parte "ítem sin material" del 3;
 * están anotados al final de purchase-order.int.spec.ts.
 */
