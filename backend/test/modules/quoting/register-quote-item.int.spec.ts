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
  'id',
  'items',
  'notes',
  'projectedExpiresAt',
  'quotedAt',
  'request',
  'responsible',
  'sequence',
  'status',
  'totals',
  'validityDays',
];

const ITEM_KEYS = [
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
];

const PART_KEYS = ['drawingNumber', 'id', 'internalCode', 'name', 'revision', 'variant'];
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
    it('registra la pieza nueva con plano y vincula los archivos de la solicitud, sin principal', async () => {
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
      expect(quotation.items).toHaveLength(1);
      const item = quotation.items[0];
      expect(Object.keys(item.part).sort()).toEqual(PART_KEYS);
      expect(item.part).toEqual({
        id: expect.any(Number),
        drawingNumber: 'EDA-PL-1043',
        revision: null,
        variant: null,
        internalCode: null,
        name: 'Eje de transmisión',
      });
      expect(item.documents).toHaveLength(2);
      for (const document of item.documents) {
        expect(Object.keys(document).sort()).toEqual(DOCUMENT_KEYS);
        expect(document.partId).toBe(item.part.id);
        expect(document.thumbnailUrl).toMatch(/^https:\/\/files\.test\//);
      }
      expect(item.documents.map((d: { id: string }) => d.id).sort()).toEqual([drawing.id, model.id].sort());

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

    it('devuelve la cotización completa con la forma exacta del ítem y los costos del ejemplo completo', async () => {
      const { quote } = await createQuotationContext(api.userId);

      const res = await api.post(`/quotations/${quote.id}/items`).send(aQuoteItemBody(refs));

      const quotation = expectData(res, 201);
      expect(Object.keys(quotation).sort()).toEqual(QUOTATION_KEYS);
      expect(quotation.id).toBe(quote.id);
      const { id, part, documents, ...item } = quotation.items[0];
      expect(Object.keys(quotation.items[0]).sort()).toEqual(ITEM_KEYS);
      expect(id).toEqual(expect.any(Number));
      expect(part.id).toEqual(expect.any(Number));
      expect(documents).toEqual([]);
      expect(item).toEqual({
        position: 1,
        type: 'SINGLE_PART',
        description: 'Eje de transmisión Ø 40 × 320 mm',
        quantity: 5,
        deliveryDays: 15,
        material: {
          materialId: refs.material.id,
          name: refs.material.name,
          quality: '1045',
          presentation: 'Barra redonda Ø 2"',
          unit: 'KG',
          supplier: { id: refs.materialSupplier.id, legalName: refs.materialSupplier.legalName },
          quantity: 12,
          unitPrice: 2900,
          cost: 34800,
        },
        ownProcesses: [
          {
            id: 1,
            processTypeId: refs.processType.id,
            processTypeName: refs.processType.name,
            description: 'Torneado de caras y centrado',
            hoursPerUnit: 0.5,
            hourlyRate: 2547,
            costPerUnit: 1273.5,
          },
        ],
        outsourcedProcesses: [
          {
            id: 1,
            name: 'Tratamiento térmico',
            description: 'Templado y revenido',
            supplier: { id: refs.processSupplier.id, legalName: refs.processSupplier.legalName },
            totalCost: 15000,
          },
        ],
        painting: {
          paintType: 'Epoxi gris RAL 7035',
          supplier: { id: refs.paintSupplier.id, legalName: refs.paintSupplier.legalName },
          liters: 2,
          pricePerLiter: 8000,
          supplyCost: 16000,
          hoursPerUnit: 0.5,
          hourlyRate: 1000,
          laborCostPerUnit: 500,
        },
        spareParts: [
          {
            id: 1,
            description: 'Rodamiento 6205 2RS',
            supplier: { id: refs.replacementSupplier.id, legalName: refs.replacementSupplier.legalName },
            quantityPerUnit: 2,
            unitPrice: 1000,
            costPerUnit: 2000,
          },
        ],
        costs: { batchCost: 65800, unitCost: 3773.5, totalCost: 84667.5 },
        discount: null,
        generalDiscountAmount: 0,
        itemDiscountAmount: 0,
        grossUnitPrice: 16933.5,
        grossTotalPrice: 84667.5,
        unitPrice: 16933.5,
        totalPrice: 84667.5,
      });
      expect(quotation.totals).toMatchObject({ subtotal: 84667.5, finalPrice: 84667.5 });
    });

    it('registra el ítem sin archivos cuando no llega documentIds', async () => {
      const { quote } = await createQuotationContext(api.userId);

      const res = await api.post(`/quotations/${quote.id}/items`).send(aMinimalQuoteItemBody(refs));

      const quotation = expectData(res, 201);
      expect(quotation.items[0].documents).toEqual([]);
      expect(quotation.items[0]).toMatchObject({
        ownProcesses: [],
        outsourcedProcesses: [],
        painting: null,
        spareParts: [],
      });
      expect(await getPrisma().quotedItemFile.count()).toBe(0);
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
      });
      expect(await getPrisma().part.count({ where: { factoryId: factory.id } })).toBe(1);
      expect(await getPrisma().quoteItem.count({ where: { quoteId: quote.id, partId: part.id } })).toBe(1);
    });

    it('usa el costo hora enviado solo en el ítem y no cambia el del catálogo', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await getPrisma().processType.findUniqueOrThrow({ where: { id: refs.processType.id } });
      const body = aMinimalQuoteItemBody(refs, {
        ownProcesses: [
          { processTypeId: refs.processType.id, description: 'Torneado', hoursPerUnit: 1, hourlyRate: 2547 },
        ],
      });

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      const quotation = expectData(res, 201);
      expect(quotation.items[0].ownProcesses[0]).toMatchObject({ id: 1, hourlyRate: 2547, costPerUnit: 2547 });
      const stored = await getPrisma().quotedOwnProcess.findMany({ where: { quoteItem: { quoteId: quote.id } } });
      expect(Number(stored[0].hourlyRate)).toBe(2547);
      const after = await getPrisma().processType.findUniqueOrThrow({ where: { id: refs.processType.id } });
      expect(after).toEqual(before);
      expect(Number(after.hourlyRateArs)).not.toBe(2547);
    });
  });

  describe('conflictos con la pieza', () => {
    it.each([
      ['NEW con el plano escrito distinto, misma revisión', 'PART_ALREADY_EXISTS', 'part.drawingNumber', 'NEW', 'p450', 'B', undefined],
      ['NEW con espacio en el plano, misma revisión', 'PART_ALREADY_EXISTS', 'part.drawingNumber', 'NEW', 'P 450', 'B', undefined],
      ['NEW con espacio final, misma revisión', 'PART_ALREADY_EXISTS', 'part.drawingNumber', 'NEW', 'P-450 ', 'B', undefined],
      ['NEW_REVISION con plano y revisión existentes', 'PART_ALREADY_EXISTS', 'part.drawingNumber', 'NEW_REVISION', 'P-450', 'B', undefined],
      ['NEW_VARIANT con plano, revisión y variante existentes', 'PART_ALREADY_EXISTS', 'part.drawingNumber', 'NEW_VARIANT', 'P-450', 'B', 'Con rosca'],
      ['NEW con el plano en otra revisión', 'PART_DRAWING_EXISTS', 'part.mode', 'NEW', 'P-450', 'C', undefined],
    ])('responde 409 y no registra nada: %s', async (_name, code, field, mode, drawingNumber, revision, variant) => {
      const { factory, quote } = await createQuotationContext(api.userId);
      await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
        variant: variant ?? null,
        name: 'Brida ciega',
      });
      const before = await snapshotQuotingDb();
      const part = aPartBody({ mode, drawingNumber, revision, name: 'Otra brida', ...(variant ? { variant } : {}) });

      const res = await api.post(`/quotations/${quote.id}/items`).send(aMinimalQuoteItemBody(refs, { part }));

      expectErrorCode(res, 409, 'Conflict', code, [{ field, message: expect.any(String) }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('referencias inexistentes', () => {
    it.each([
      ['material', 'MATERIAL_NOT_FOUND', (b: any) => ({ ...b, material: { ...b.material, materialId: 999999 } })],
      [
        'tipo de proceso',
        'PROCESS_TYPE_NOT_FOUND',
        (b: any) => ({ ...b, ownProcesses: [{ ...b.ownProcesses[0], processTypeId: 999999 }] }),
      ],
      ['proveedor del material', 'SUPPLIER_NOT_FOUND', (b: any) => ({ ...b, material: { ...b.material, supplierId: 999999 } })],
      [
        'proveedor del tercerizado',
        'SUPPLIER_NOT_FOUND',
        (b: any) => ({ ...b, outsourcedProcesses: [{ ...b.outsourcedProcesses[0], supplierId: 999999 }] }),
      ],
      ['proveedor de la pintura', 'SUPPLIER_NOT_FOUND', (b: any) => ({ ...b, painting: { ...b.painting, supplierId: 999999 } })],
      [
        'proveedor del repuesto',
        'SUPPLIER_NOT_FOUND',
        (b: any) => ({ ...b, spareParts: [{ ...b.spareParts[0], supplierId: 999999 }] }),
      ],
      ['pieza existente', 'PART_NOT_FOUND', (b: any) => ({ ...b, part: { mode: 'EXISTING', partId: 999999 } })],
      ['archivo', 'FILE_NOT_FOUND', (b: any) => ({ ...b, documentIds: [MISSING_FILE_ID] })],
    ])('responde 404 por %s inexistente y no deja pieza ni ítem', async (_name, code, mutate) => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(mutate(aQuoteItemBody(refs)));

      expectErrorCode(res, 404, 'Not Found', code);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
