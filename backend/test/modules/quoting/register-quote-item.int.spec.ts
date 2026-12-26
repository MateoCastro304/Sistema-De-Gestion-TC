import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aPartBody, createPart } from '../../shared/factories/part.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import {
  aMinimalQuoteItemBody,
  aQuoteItemBody,
  createItemRefs,
  ItemRefs,
} from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

const QUOTATION_KEYS = [
  'code',
  'commercialConditions',
  'createdAt',
  'currency',
  'exchangeRate',
  'expiresAt',
  'history',
  'id',
  'items',
  'notes',
  'projectedExpiresAt',
  'purchaseOrder',
  'quotedAt',
  'request',
  'responsible',
  'sequence',
  'status',
  'totals',
  'validityDays',
];

const ITEM_KEYS = [
  'agreedTotalPrice',
  'agreedUnitPrice',
  'awarded',
  'components',
  'costs',
  'deliveryDays',
  'description',
  'discount',
  'documents',
  'generalDiscountAmount',
  'grossTotalPrice',
  'grossUnitPrice',
  'id',
  'itemDiscountAmount',
  'material',
  'outsourcedProcesses',
  'ownProcesses',
  'painting',
  'part',
  'position',
  'quantity',
  'spareParts',
  'totalPrice',
  'type',
  'unitPrice',
  'workOrder',
];

const PART_KEYS = ['drawingNumber', 'id', 'internalCode', 'name', 'otherItemCount', 'revision', 'variant'];
const DOCUMENT_KEYS = [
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
const MISSING_FILE_ID = '00000000-0000-4000-8000-000000000001';

describe('POST /quotations/:quotationId/items', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
  });

  describe('registro de un ítem', () => {
    it('registra la pieza nueva con plano, vincula los archivos y devuelve la cotización con la forma exacta', async () => {
      const { factory, quote, quoteRequest } = await createQuotationContext(api.userId);
      const drawing = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: api.userId });
      const model = await createFile({
        quoteRequestId: quoteRequest.id,
        uploadedByUserId: api.userId,
        documentType: 'MODEL_3D',
        extension: 'step',
      });
      const body = aQuoteItemBody(refs, { documentIds: [drawing.id, model.id] });

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      const quotation = expectData(res, 201);
      expect(Object.keys(quotation).sort()).toEqual(QUOTATION_KEYS);
      expect(quotation.items).toHaveLength(1);
      const item = quotation.items[0];
      expect(Object.keys(item).sort()).toEqual(ITEM_KEYS);
      expect(Object.keys(item.part).sort()).toEqual(PART_KEYS);
      expect(item.part).toEqual({
        id: expect.any(Number),
        drawingNumber: 'EDA-PL-1043',
        revision: null,
        variant: null,
        internalCode: null,
        name: 'Eje de transmisión',
        otherItemCount: 0,
      });
      expect(item.documents).toHaveLength(2);
      for (const document of item.documents) {
        expect(Object.keys(document).sort()).toEqual(DOCUMENT_KEYS);
        expect(document.partId).toBe(item.part.id);
        expect(document.thumbnailUrl).toMatch(/^https:\/\/files\.test\//);
      }

      const parts = await getPrisma().part.findMany({ where: { factoryId: factory.id } });
      expect(parts).toHaveLength(1);
      expect(parts[0]).toMatchObject({
        id: item.part.id,
        drawingNumber: 'EDA-PL-1043',
        revision: null,
        name: 'Eje de transmisión',
        createdByUserId: api.userId,
      });
      const files = await getPrisma().file.findMany({ where: { id: { in: [drawing.id, model.id] } } });
      expect(files.map((f) => f.partId)).toEqual([parts[0].id, parts[0].id]);
      expect(await getPrisma().quoteItem.count({ where: { quoteId: quote.id } })).toBe(1);
      expect(await getPrisma().quotedItemFile.count({ where: { quoteItemId: item.id } })).toBe(2);
    });

    it('vincula una pieza existente de la fábrica sin crear otra', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      const part = await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
        name: 'Brida ciega',
      });
      const body = aMinimalQuoteItemBody(refs, { part: { mode: 'EXISTING', partId: part.id } });

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      const quotation = expectData(res, 201);
      expect(quotation.items[0].part).toEqual({
        id: part.id,
        drawingNumber: 'P-450',
        revision: 'B',
        variant: null,
        internalCode: null,
        name: 'Brida ciega',
        otherItemCount: 0,
      });
      expect(await getPrisma().part.count({ where: { factoryId: factory.id } })).toBe(1);
      expect(await getPrisma().quoteItem.count({ where: { quoteId: quote.id, partId: part.id } })).toBe(1);
    });

    it('registra una pieza sin plano con el código interno siguiente y vincula sus archivos', async () => {
      const { factory, quote, quoteRequest } = await createQuotationContext(api.userId, { factoryCode: 'OXY' });
      for (const sequence of [1, 2]) {
        await createPart({
          factoryId: factory.id,
          createdByUserId: api.userId,
          internalSequence: sequence,
          factoryCode: 'OXY',
        });
      }
      const file = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: api.userId });
      const body = aMinimalQuoteItemBody(refs, {
        part: { mode: 'NEW_WITHOUT_DRAWING', name: 'Buje de bronce' },
        documentIds: [file.id],
      });

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      const quotation = expectData(res, 201);
      expect(quotation.items[0].part).toEqual({
        id: expect.any(Number),
        drawingNumber: null,
        revision: null,
        variant: null,
        internalCode: 'OXY-0003',
        name: 'Buje de bronce',
        otherItemCount: 0,
      });
      const stored = await getPrisma().part.findUniqueOrThrow({ where: { id: quotation.items[0].part.id } });
      expect(stored.internalCode).toBe('OXY-0003');
      const storedFile = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(storedFile.partId).toBe(stored.id);
    });

    it('asigna códigos internos distintos a dos pedidos simultáneos de piezas sin plano de la misma fábrica', async () => {
      const first = await createQuotationContext(api.userId, { factoryCode: 'OXY' });
      const second = await createQuotationContext(api.userId, {
        existing: { factoryId: first.factory.id, managerId: first.manager.id },
      });
      const body = aMinimalQuoteItemBody(refs, { part: { mode: 'NEW_WITHOUT_DRAWING', name: 'Buje de bronce' } });

      const [resFirst, resSecond] = await Promise.all([
        api.post(`/quotations/${first.quote.id}/items`).send(body),
        api.post(`/quotations/${second.quote.id}/items`).send(body),
      ]);

      const codes = [expectData(resFirst, 201), expectData(resSecond, 201)].map((q) => q.items[0].part.internalCode);
      expect([...codes].sort()).toEqual(['OXY-0001', 'OXY-0002']);
      const stored = await getPrisma().part.findMany({ where: { factoryId: first.factory.id } });
      expect(stored.map((p) => p.internalCode).sort()).toEqual(['OXY-0001', 'OXY-0002']);
    });
  });

  describe('conflictos y rechazos de negocio', () => {
    it('responde 409 PART_ALREADY_EXISTS si la pieza ya existe en la fábrica y no registra nada', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
        name: 'Brida ciega',
      });
      const before = await snapshotQuotingDb();
      const part = aPartBody({ mode: 'NEW', drawingNumber: 'p450', revision: 'B', name: 'Otra brida' });

      const res = await api.post(`/quotations/${quote.id}/items`).send(aMinimalQuoteItemBody(refs, { part }));

      expectErrorCode(res, 409, 'Conflict', 'PART_ALREADY_EXISTS', [
        { field: 'part.drawingNumber', message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 409 FILE_BELONGS_TO_OTHER_PART si un archivo ya es de otra pieza y no registra nada', async () => {
      const { factory, quote, quoteRequest } = await createQuotationContext(api.userId);
      const other = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-1' });
      const file = await createFile({
        quoteRequestId: quoteRequest.id,
        uploadedByUserId: api.userId,
        partId: other.id,
      });
      const before = await snapshotQuotingDb();

      const res = await api
        .post(`/quotations/${quote.id}/items`)
        .send(aMinimalQuoteItemBody(refs, { documentIds: [file.id] }));

      expectErrorCode(res, 409, 'Conflict', 'FILE_BELONGS_TO_OTHER_PART', [
        { field: 'documentIds', message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 409 QUOTATION_NOT_DRAFT si la cotización no es un borrador y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId, { status: 'QUOTED' });
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(aMinimalQuoteItemBody(refs));

      expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_DRAFT');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 si el proveedor del repuesto es de otro tipo y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();
      const body = aQuoteItemBody(refs, {
        spareParts: [
          { description: 'Rodamiento', supplierId: refs.materialSupplier.id, quantityPerUnit: 1, unitPrice: 1000 },
        ],
      });

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'spareParts[0].supplierId', message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('referencias inexistentes', () => {
    it.each([
      ['material', 'MATERIAL_NOT_FOUND', (b: any) => ({ ...b, material: { ...b.material, materialId: 999999 } })],
      ['proveedor', 'SUPPLIER_NOT_FOUND', (b: any) => ({ ...b, material: { ...b.material, supplierId: 999999 } })],
      ['pieza existente', 'PART_NOT_FOUND', (b: any) => ({ ...b, part: { mode: 'EXISTING', partId: 999999 } })],
      ['archivo', 'FILE_NOT_FOUND', (b: any) => ({ ...b, documentIds: [MISSING_FILE_ID] })],
    ])('responde 404 por %s inexistente y no deja pieza ni ítem', async (_name, code, mutate) => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(mutate(aQuoteItemBody(refs)));

      expectErrorCode(res, 404, 'Not Found', code);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 FILE_NOT_FOUND si un documentIds no existe aunque otro sí, y no vincula ni registra nada', async () => {
      const { quote, quoteRequest } = await createQuotationContext(api.userId);
      const file = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: api.userId });
      const before = await snapshotQuotingDb();

      const res = await api
        .post(`/quotations/${quote.id}/items`)
        .send(aQuoteItemBody(refs, { documentIds: [file.id, MISSING_FILE_ID] }));

      expectErrorCode(res, 404, 'Not Found', 'FILE_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
      expect((await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } })).partId).toBeNull();
      expect(await getPrisma().part.count()).toBe(0);
      expect(await getPrisma().quoteItem.count()).toBe(0);
    });
  });
});
