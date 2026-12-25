import { INestApplication } from '@nestjs/common';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import {
  EC_COMPONENT_KEYS,
  EC_ITEM_KEYS,
  ITEM_COSTS_KEYS,
  ITEM_DOCUMENT_KEYS,
  ITEM_PART_KEYS,
} from '../../shared/contract/quote-item';
import { anAssemblyBody, findStoredItems } from '../../shared/factories/assembly.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, ItemRefs, withBodyPath } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('POST /quotations/:quotationId/items con componentes', () => {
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

  const newPart = (drawingNumber: string, revision: string | null, name: string) => ({
    id: expect.any(Number),
    drawingNumber,
    revision,
    variant: null,
    internalCode: null,
    name,
    otherItemCount: 0,
  });

  const material = (presentation: string, quantity: number, unitPrice: number, cost: number) => ({
    materialId: refs.material.id,
    name: refs.material.name,
    quality: refs.material.quality,
    active: true,
    presentation,
    unit: 'KG',
    supplier: { id: refs.materialSupplier.id, legalName: refs.materialSupplier.legalName, active: true },
    quantity,
    unitPrice,
    cost,
  });

  const ownProcess = (description: string, hoursPerUnit: number, costPerUnit: number) => ({
    id: 1,
    processTypeId: refs.processType.id,
    processTypeName: refs.processType.name,
    description,
    hoursPerUnit,
    hourlyRate: 2000,
    costPerUnit,
  });

  describe('registro de un conjunto', () => {
    it('registra el conjunto con sus componentes y piezas, con la forma y los costos exactos, y lo persiste', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);

      const res = await api.post(`/quotations/${quote.id}/items`).send(anAssemblyBody(refs));

      const quotation = expectData(res, 201);
      expectQuotationShape(quotation);
      expect(quotation.items).toHaveLength(1);
      const [assembly] = quotation.items;
      expect(Object.keys(assembly).sort()).toEqual(EC_ITEM_KEYS);
      expect(Object.keys(assembly.costs).sort()).toEqual(ITEM_COSTS_KEYS);
      expect(assembly).toMatchObject({
        position: 1,
        type: 'ASSEMBLY',
        quantity: 3,
        deliveryDays: 20,
        material: null,
        painting: null,
        discount: null,
        grossUnitPrice: 13000,
        grossTotalPrice: 39000,
        unitPrice: 13000,
        totalPrice: 39000,
      });
      expect(assembly.part).toEqual(newPart('RED-100', 'A', 'Reductor de velocidad'));
      expect(assembly.ownProcesses).toEqual([ownProcess('Armado del reductor', 1, 2000)]);
      expect(assembly.costs).toEqual({
        batchCost: 0,
        unitCost: 2000,
        ownCost: 6000,
        componentsCost: 33000,
        totalCost: 39000,
      });
      expect(quotation.totals).toMatchObject({ subtotal: 39000, finalPrice: 39000 });

      expect(assembly.components).toHaveLength(2);
      const [shaft, housing] = assembly.components;
      for (const component of [shaft, housing]) {
        expect(Object.keys(component).sort()).toEqual(EC_COMPONENT_KEYS);
        expect(Object.keys(component.costs).sort()).toEqual(ITEM_COSTS_KEYS);
        expect(Object.keys(component.part).sort()).toEqual(ITEM_PART_KEYS);
      }
      expect(shaft).toEqual({
        id: expect.any(Number),
        position: 1,
        type: 'SINGLE_PART',
        part: newPart('P-210', null, 'Eje'),
        description: 'Eje',
        quantityPerAssembly: 2,
        effectiveQuantity: 6,
        documents: [],
        material: material('Barra redonda Ø 1"', 12, 1000, 12000),
        ownProcesses: [ownProcess('Torneado', 0.5, 1000)],
        outsourcedProcesses: [],
        painting: null,
        spareParts: [],
        components: [],
        costs: { batchCost: 12000, unitCost: 1000, ownCost: 18000, componentsCost: 0, totalCost: 18000 },
      });
      expect(housing).toEqual({
        id: expect.any(Number),
        position: 2,
        type: 'SINGLE_PART',
        part: newPart('P-211', null, 'Carcasa'),
        description: 'Carcasa',
        quantityPerAssembly: 1,
        effectiveQuantity: 3,
        documents: [],
        material: material('Pieza fundida', 30, 300, 9000),
        ownProcesses: [ownProcess('Fresado de asientos', 1, 2000)],
        outsourcedProcesses: [],
        painting: null,
        spareParts: [],
        components: [],
        costs: { batchCost: 9000, unitCost: 2000, ownCost: 15000, componentsCost: 0, totalCost: 15000 },
      });

      const stored = await findStoredItems(quote.id);
      expect(stored).toHaveLength(3);
      expect(stored.find((item) => item.id === assembly.id)).toEqual({
        id: assembly.id,
        parentItemId: null,
        itemType: 'ASSEMBLY',
        quantity: 3,
        deliveryDays: 20,
        batchCost: 0,
        unitCost: 2000,
        ownCost: 6000,
        componentsCost: 33000,
        totalCost: 39000,
        unitPrice: 13000,
        totalPrice: 39000,
      });
      const storedComponent = { itemType: 'SINGLE_PART', deliveryDays: null, unitPrice: null, totalPrice: null };
      expect(stored.find((item) => item.id === shaft.id)).toEqual({
        ...storedComponent,
        id: shaft.id,
        parentItemId: assembly.id,
        quantity: 2,
        batchCost: 12000,
        unitCost: 1000,
        ownCost: 18000,
        componentsCost: 0,
        totalCost: 18000,
      });
      expect(stored.find((item) => item.id === housing.id)).toEqual({
        ...storedComponent,
        id: housing.id,
        parentItemId: assembly.id,
        quantity: 1,
        batchCost: 9000,
        unitCost: 2000,
        ownCost: 15000,
        componentsCost: 0,
        totalCost: 15000,
      });
      const parts = await getPrisma().part.findMany({ where: { factoryId: factory.id }, orderBy: { id: 'asc' } });
      expect(parts.map((part) => part.drawingNumber).sort()).toEqual(['P-210', 'P-211', 'RED-100']);
      const storedQuote = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect([Number(storedQuote.subtotal), Number(storedQuote.finalPrice)]).toEqual([39000, 39000]);
    });

    it('vincula el mismo archivo al conjunto y a un componente, y el archivo queda con la pieza del conjunto', async () => {
      const { quote, quoteRequest } = await createQuotationContext(api.userId);
      const file = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: api.userId });
      const body = withBodyPath(anAssemblyBody(refs, { documentIds: [file.id] }), 'components[0].documentIds', [
        file.id,
      ]);

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      const [assembly] = expectData(res, 201).items;
      const [shaft, housing] = assembly.components;
      for (const documents of [assembly.documents, shaft.documents]) {
        expect(documents).toHaveLength(1);
        expect(Object.keys(documents[0]).sort()).toEqual(ITEM_DOCUMENT_KEYS);
        expect(documents[0]).toMatchObject({ id: file.id, partId: assembly.part.id });
      }
      expect(housing.documents).toEqual([]);
      const stored = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(stored.partId).toBe(assembly.part.id);
      const links = await getPrisma().quotedItemFile.findMany({
        where: { fileId: file.id },
        orderBy: { quoteItemId: 'asc' },
      });
      expect(links.map((link) => link.quoteItemId)).toEqual([assembly.id, shaft.id].sort((a, b) => a - b));
    });
  });

  describe('rechazos que no registran nada', () => {
    it('responde 400 con la ruta del componente si trae cantidad propia', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();
      const body = withBodyPath(anAssemblyBody(refs), 'components[0].quantity', 2);

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        {
          field: 'components[0].quantity',
          message: 'Un componente no tiene cantidad ni plazo propios: indicá la cantidad por conjunto',
        },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 MATERIAL_NOT_FOUND si el material de un componente no existe', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();
      const body = withBodyPath(anAssemblyBody(refs), 'components[1].material.materialId', 999999);

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      expectErrorCode(res, 404, 'Not Found', 'MATERIAL_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 422 ASSEMBLY_WITHOUT_COMPONENTS si el conjunto llega sin componentes', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(anAssemblyBody(refs, { components: [] }));

      expectErrorCode(res, 422, 'Unprocessable Content', 'ASSEMBLY_WITHOUT_COMPONENTS');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 409 PART_ALREADY_EXISTS con la ruta del componente si su pieza ya existe', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-210', name: 'Eje' });
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(anAssemblyBody(refs));

      expectErrorCode(res, 409, 'Conflict', 'PART_ALREADY_EXISTS', [
        { field: 'components[0].part.drawingNumber', message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
