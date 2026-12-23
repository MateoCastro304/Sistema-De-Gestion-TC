import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { aPartBody, createPart } from '../../shared/factories/part.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { deactivateMaterial } from '../../shared/factories/material.factory';
import { deactivateSupplier } from '../../shared/factories/supplier-factory';
import {
  aQuoteItemBody,
  createItemRefs,
  ItemRefs,
  withBodyPath,
} from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

/**
 * Ruta provisoria del `field` del 400 por material dado de baja. La definición contractual está
 * pendiente: si cambia, se cambia solo acá.
 */
const INACTIVE_MATERIAL_FIELD = 'material.materialId';

const MATERIAL_KEYS = [
  'active',
  'cost',
  'materialId',
  'name',
  'presentation',
  'quality',
  'quantity',
  'supplier',
  'unit',
  'unitPrice',
];
const OWN_PROCESS_KEYS = [
  'costPerUnit',
  'description',
  'hourlyRate',
  'hoursPerUnit',
  'id',
  'processTypeId',
  'processTypeName',
];
const OUTSOURCED_KEYS = ['description', 'id', 'name', 'supplier', 'totalCost'];
const PAINTING_KEYS = [
  'hourlyRate',
  'hoursPerUnit',
  'laborCostPerUnit',
  'liters',
  'paintType',
  'pricePerLiter',
  'supplier',
  'supplyCost',
];
const SPARE_PART_KEYS = ['costPerUnit', 'description', 'id', 'quantityPerUnit', 'supplier', 'unitPrice'];
const SUPPLIER_KEYS = ['active', 'id', 'legalName'];

describe('Ítem a partir de una cotización anterior', () => {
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

  /**
   * Cotización base emitida (QUOTED) con un ítem completo (las cuatro partidas con proveedor) de la
   * pieza P-450 rev A, cotizado con un precio hora de 20.000.
   */
  async function seedBase(bodyOverrides: Record<string, unknown> = {}) {
    const context = await createQuotationContext(api.userId);
    const body = aQuoteItemBody(refs, {
      part: aPartBody({ drawingNumber: 'P-450', revision: 'A', name: 'Brida ciega' }),
      ownProcesses: [
        {
          processTypeId: refs.processType.id,
          description: 'Torneado de caras',
          hoursPerUnit: 0.5,
          hourlyRate: 20000,
        },
      ],
      ...bodyOverrides,
    });
    expectData(await api.post(`/quotations/${context.quote.id}/items`).send(body), 201);
    const status = await getPrisma().status.findUniqueOrThrow({
      where: { scope_name: { scope: 'QUOTE', name: 'QUOTED' } },
    });
    await getPrisma().quote.update({
      where: { id: context.quote.id },
      data: { statusId: status.id, quotedAt: new Date('2026-12-01'), expiresAt: new Date('2026-12-31') },
    });
    return context;
  }

  /** Cuerpo de `POST …/items` con los datos de un ítem de la base, pieza y cantidad propias. */
  function bodyFromBase(item: any, overrides: Record<string, unknown>): Record<string, any> {
    return {
      type: item.type,
      description: item.description,
      material: {
        materialId: item.material.materialId,
        presentation: item.material.presentation,
        unit: item.material.unit,
        supplierId: item.material.supplier.id,
        quantity: item.material.quantity,
        unitPrice: item.material.unitPrice,
      },
      ownProcesses: item.ownProcesses.map((p: any) => ({
        processTypeId: p.processTypeId,
        description: p.description,
        hoursPerUnit: p.hoursPerUnit,
        hourlyRate: p.hourlyRate,
      })),
      outsourcedProcesses: item.outsourcedProcesses.map((p: any) => ({
        name: p.name,
        description: p.description,
        supplierId: p.supplier.id,
        totalCost: p.totalCost,
      })),
      painting: {
        paintType: item.painting.paintType,
        supplierId: item.painting.supplier.id,
        liters: item.painting.liters,
        pricePerLiter: item.painting.pricePerLiter,
        hoursPerUnit: item.painting.hoursPerUnit,
        hourlyRate: item.painting.hourlyRate,
      },
      spareParts: item.spareParts.map((p: any) => ({
        description: p.description,
        supplierId: p.supplier.id,
        quantityPerUnit: p.quantityPerUnit,
        unitPrice: p.unitPrice,
      })),
      ...overrides,
    };
  }

  describe('GET /quotations/:quotationId como base', () => {
    it('devuelve el desglose del ítem con la forma exacta de cada partida y el proveedor con active', async () => {
      const base = await seedBase();

      const res = await api.get(`/quotations/${base.quote.id}`);

      const quotation = expectData(res, 200);
      expect(quotation.status).toBe('QUOTED');
      expect(quotation.items).toHaveLength(1);
      const [item] = quotation.items;
      // Limitación conocida: la ausencia de `components` en el ítem depende de HU-14.2 y no se verifica acá,
      // por eso no se compara la lista completa de claves del ítem.
      expect(Object.keys(item.material).sort()).toEqual(MATERIAL_KEYS);
      expect(item.material).toMatchObject({
        materialId: refs.material.id,
        name: refs.material.name,
        quality: refs.material.quality,
        active: true,
      });
      expect(item.ownProcesses).toHaveLength(1);
      expect(Object.keys(item.ownProcesses[0]).sort()).toEqual(OWN_PROCESS_KEYS);
      expect(item.outsourcedProcesses).toHaveLength(1);
      expect(Object.keys(item.outsourcedProcesses[0]).sort()).toEqual(OUTSOURCED_KEYS);
      expect(Object.keys(item.painting).sort()).toEqual(PAINTING_KEYS);
      expect(item.spareParts).toHaveLength(1);
      expect(Object.keys(item.spareParts[0]).sort()).toEqual(SPARE_PART_KEYS);
      const suppliers = [
        [item.material.supplier, refs.materialSupplier],
        [item.outsourcedProcesses[0].supplier, refs.processSupplier],
        [item.painting.supplier, refs.paintSupplier],
        [item.spareParts[0].supplier, refs.replacementSupplier],
      ];
      for (const [supplier, ref] of suppliers) {
        expect(Object.keys(supplier).sort()).toEqual(SUPPLIER_KEYS);
        expect(supplier).toEqual({ id: ref.id, legalName: ref.legalName, active: true });
      }
    });

    it('devuelve el precio hora tal como se cotizó aunque el catálogo haya cambiado', async () => {
      const base = await seedBase();
      await getPrisma().processType.update({
        where: { id: refs.processType.id },
        data: { hourlyRateArs: 25000 },
      });

      const res = await api.get(`/quotations/${base.quote.id}`);

      const quotation = expectData(res, 200);
      expect(quotation.items[0].ownProcesses[0].hourlyRate).toBe(20000);
      const catalog = await getPrisma().processType.findUniqueOrThrow({ where: { id: refs.processType.id } });
      expect(Number(catalog.hourlyRateArs)).toBe(25000);
    });

    it('devuelve material.active false con el material dado de baja y el resto sin cambios', async () => {
      const base = await seedBase();
      await deactivateMaterial(refs.material.id);

      const res = await api.get(`/quotations/${base.quote.id}`);

      const [item] = expectData(res, 200).items;
      expect(item.material.active).toBe(false);
      expect(item.material.materialId).toBe(refs.material.id);
      expect(item.material.supplier.active).toBe(true);
    });

    it.each([
      ['material', 'materialSupplier', (item: any) => item.material.supplier],
      ['proceso tercerizado', 'processSupplier', (item: any) => item.outsourcedProcesses[0].supplier],
      ['pintura', 'paintSupplier', (item: any) => item.painting.supplier],
      ['repuesto', 'replacementSupplier', (item: any) => item.spareParts[0].supplier],
    ] as const)(
      'devuelve supplier.active false y sigue mostrando al proveedor dado de baja en %s',
      async (_partida, refKey, pick) => {
        const base = await seedBase();
        const supplier = refs[refKey];
        await deactivateSupplier(supplier.id);

        const res = await api.get(`/quotations/${base.quote.id}`);

        const [item] = expectData(res, 200).items;
        expect(pick(item)).toEqual({ id: supplier.id, legalName: supplier.legalName, active: false });
        const others = [
          item.material.supplier,
          item.outsourcedProcesses[0].supplier,
          item.painting.supplier,
          item.spareParts[0].supplier,
        ].filter((s) => s.id !== supplier.id);
        expect(others.map((s) => s.active)).toEqual([true, true, true]);
      },
    );
  });

  describe('POST /quotations/:quotationId/items con los datos de una base', () => {
    it('vincula el ítem a la pieza que se cotiza (rev B), sin vínculo con la base ni cambios en ella', async () => {
      const base = await seedBase();
      const baseBefore = expectData(await api.get(`/quotations/${base.quote.id}`), 200);
      const target = await createQuotationContext(api.userId, {
        existing: { factoryId: base.factory.id, managerId: base.manager.id },
      });
      const partB = await createPart({
        factoryId: base.factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
        name: 'Brida ciega',
      });
      const body = bodyFromBase(baseBefore.items[0], {
        part: { mode: 'EXISTING', partId: partB.id },
        quantity: 10,
        deliveryDays: 20,
      });

      const res = await api.post(`/quotations/${target.quote.id}/items`).send(body);

      const quotation = expectData(res, 201);
      expect(quotation.items).toHaveLength(1);
      const [item] = quotation.items;
      expect(item.part).toMatchObject({ id: partB.id, drawingNumber: 'P-450', revision: 'B' });
      expect(item).toMatchObject({ quantity: 10, deliveryDays: 20 });
      expect(item.ownProcesses[0].hourlyRate).toBe(20000);
      const stored = await getPrisma().quoteItem.findMany({ where: { quoteId: target.quote.id } });
      expect(stored).toHaveLength(1);
      expect(stored[0].partId).toBe(partB.id);
      const baseItems = await getPrisma().quoteItem.findMany({ where: { quoteId: base.quote.id } });
      expect(baseItems).toHaveLength(1);
      expect(baseItems[0].partId).not.toBe(partB.id);
      expect(await getPrisma().part.count({ where: { factoryId: base.factory.id } })).toBe(2);
      expect(expectData(await api.get(`/quotations/${base.quote.id}`), 200)).toEqual(baseBefore);
    });

    it('registra el ítem modificado (sin tercerizados, sin la clave painting ni repuestos) y la base queda idéntica', async () => {
      const base = await seedBase();
      const baseBefore = expectData(await api.get(`/quotations/${base.quote.id}`), 200);
      const target = await createQuotationContext(api.userId, {
        existing: { factoryId: base.factory.id, managerId: base.manager.id },
      });
      const partB = await createPart({
        factoryId: base.factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
        name: 'Brida ciega',
      });
      const body = bodyFromBase(baseBefore.items[0], {
        part: { mode: 'EXISTING', partId: partB.id },
        quantity: 5,
        deliveryDays: 15,
        outsourcedProcesses: [],
        // Se omite la clave `painting` (no se envía `null`).
        painting: undefined,
        spareParts: [],
      });

      const res = await api.post(`/quotations/${target.quote.id}/items`).send(body);

      const [item] = expectData(res, 201).items;
      expect(item.outsourcedProcesses).toEqual([]);
      expect(item.painting).toBeNull();
      expect(item.spareParts).toEqual([]);
      expect(item.ownProcesses).toHaveLength(1);
      expect(expectData(await api.get(`/quotations/${base.quote.id}`), 200)).toEqual(baseBefore);
      expect(await getPrisma().quotedOutsourcedProcess.count({ where: { quoteItemId: item.id } })).toBe(0);
    });
  });

  describe('POST /quotations/:quotationId/items con datos que no se pueden registrar', () => {
    it('responde 400 sobre el material dado de baja (no 404) y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      await deactivateMaterial(refs.material.id);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(aQuoteItemBody(refs));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: INACTIVE_MATERIAL_FIELD, message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    const spareBody = (supplierId: number) =>
      aQuoteItemBody(refs, {
        spareParts: [{ description: 'Rodamiento', supplierId, quantityPerUnit: 1, unitPrice: 1000 }],
      });

    it('responde 400 sobre el proveedor de repuestos dado de baja y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      await deactivateSupplier(refs.replacementSupplier.id);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(spareBody(refs.replacementSupplier.id));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'spareParts[0].supplierId', message: expect.any(String) },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 sobre el proveedor que no es de tipo Repuesto y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${quote.id}/items`).send(spareBody(refs.materialSupplier.id));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'spareParts[0].supplierId', message: 'El proveedor no es de tipo Repuesto.' },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 401 UNAUTHENTICATED sin sesión y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer()).post(`/quotations/${quote.id}/items`).send(aQuoteItemBody(refs));

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 con los dos campos si faltan la cantidad y el plazo (no se copian de la base) y no registra nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();
      const body = withBodyPath(withBodyPath(aQuoteItemBody(refs), 'quantity', undefined), 'deliveryDays', undefined);

      const res = await api.post(`/quotations/${quote.id}/items`).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      const details = [...res.body.details].sort((a: any, b: any) => a.field.localeCompare(b.field));
      expect(details).toEqual([
        { field: 'deliveryDays', message: 'Ingresá el plazo de entrega' },
        { field: 'quantity', message: 'Ingresá la cantidad' },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
