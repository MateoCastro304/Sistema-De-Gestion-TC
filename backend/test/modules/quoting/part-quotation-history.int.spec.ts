import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFactory } from '../../shared/factories/factory.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createQuoteComponent } from '../../shared/factories/quote-component.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { createQuotationRecord } from '../../shared/factories/quotation-query.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { clearQuotingTables, snapshotQuotingDb } from '../../shared/factories/quoting-db';
import { clearWorkOrders, createWorkOrder } from '../../shared/factories/work-order.factory';

const MISSING_ID = 999999;

type Manager = { factoryId: number; id: number };

type QuotationSeed = {
  /** Número de la solicitud: el código es `COT-<number>-<sequence>`. */
  number: number;
  sequence?: number;
  status: QuotationStatusName;
  /** `AAAA-MM-DD`. No se usa en un borrador. */
  quotedAt?: string;
  currency?: 'ARS' | 'USD';
  exchangeRate?: number;
  notes?: string;
  /** Solicitud existente, para una segunda cotización. */
  quoteRequestId?: number;
  manager?: Manager;
};

describe('GET /factories/:factoryId/parts/history', () => {
  let app: INestApplication;
  let ec: Api;
  let refs: ItemRefs;
  let factoryId: number;
  let manager: Manager;

  const url = (id: number) => `/factories/${id}/parts/history`;

  async function clearTables(): Promise<void> {
    await clearWorkOrders();
    await getPrisma().purchaseOrder.deleteMany();
    await clearQuotingTables();
  }

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    ec = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearTables();
    refs = await createItemRefs();
    const factory = await createFactory({ code: 'OXY' });
    factoryId = factory.id;
    manager = await createManager({ factoryId });
  });

  const partIn = (overrides: Partial<Parameters<typeof createPart>[0]> = {}) =>
    createPart({ factoryId, createdByUserId: ec.userId, drawingNumber: 'P-450', ...overrides });

  async function aQuotation(seed: QuotationSeed) {
    const { quoteRequest, quote } = await createQuotationRecord({
      manager: seed.manager ?? manager,
      assignedUserId: ec.userId,
      status: seed.status,
      number: seed.number,
      sequence: seed.sequence,
      quoteRequestId: seed.quoteRequestId,
    });
    const quotedAt = new Date(seed.quotedAt ?? '2026-10-01');
    const updated = await getPrisma().quote.update({
      where: { id: quote.id },
      data: {
        currency: seed.currency ?? 'ARS',
        exchangeRate: seed.exchangeRate ?? 1380,
        notes: seed.notes ?? null,
        ...(seed.status === 'DRAFT'
          ? {}
          : { quotedAt, expiresAt: new Date(quotedAt.getTime() + 30 * 24 * 3600 * 1000) }),
      },
    });
    return { quoteRequest, quote: updated };
  }

  const anItem = (quoteId: number, partId: number, quantity?: number) =>
    createQuoteItem({ quoteId, partId, refs, quantity });

  /** Orden de compra informal que adjudica los ítems dados con su precio pactado. */
  async function award(quoteId: number, itemIds: number[], orderNotes: string | null = null): Promise<void> {
    await getPrisma().purchaseOrder.create({
      data: {
        quoteId,
        type: 'INFORMAL',
        date: new Date('2026-10-15'),
        notes: orderNotes,
        registeredByUserId: ec.userId,
      },
    });
    await getPrisma().quoteItem.updateMany({ where: { id: { in: itemIds } }, data: { agreedUnitPrice: 40 } });
  }

  /** Una pieza P-450 con una cotización emitida. */
  async function seedIssuedHistory() {
    const part = await partIn();
    const { quote } = await aQuotation({ number: 300, status: 'QUOTED' });
    await anItem(quote.id, part.id);
    return { part, quote };
  }

  const rowsOf = (body: any): any[] => body.items.flatMap((group: { quotations: any[] }) => group.quotations);

  describe('contenido del historial', () => {
    it('devuelve sin paginar un grupo por pieza del plano completo, con cada cotización emitida y sus datos, sin escribir nada', async () => {
      const revisionA = await partIn({ revision: 'A', name: 'Brida ciega 4"' });
      const revisionB = await partIn({ revision: 'B', variant: 'con chaveta', name: 'Brida ciega 4" con chaveta' });
      const otherPart = await partIn({ drawingNumber: 'P-999' });
      await partIn({ drawingNumber: 'P-4500' });

      const awarded = await aQuotation({
        number: 98,
        sequence: 2,
        status: 'AWARDED',
        quotedAt: '2026-09-30',
        currency: 'USD',
        exchangeRate: 1350,
        notes: 'Precio especial por volumen.',
      });
      const firstItem = await anItem(awarded.quote.id, otherPart.id);
      const awardedItem = await anItem(awarded.quote.id, revisionA.id, 10);
      // El precio unitario es el cotizado con descuentos: ni el bruto ni el pactado.
      await getPrisma().quoteItem.update({
        where: { id: awardedItem.id },
        data: {
          discountPercentage: 20,
          discountReason: 'Cliente frecuente',
          itemDiscountAmount: 103,
          grossUnitPrice: 51.5,
          grossTotalPrice: 515,
          unitPrice: 41.2,
          totalPrice: 412,
        },
      });
      await award(awarded.quote.id, [firstItem.id, awardedItem.id], 'Aprobado por WhatsApp.');
      await createWorkOrder({ quoteItemId: firstItem.id });
      const workOrder = await createWorkOrder({ quoteItemId: awardedItem.id });

      const expired = await aQuotation({ number: 120, status: 'EXPIRED', quotedAt: '2026-11-12' });
      const expiredItem = await anItem(expired.quote.id, revisionA.id, 4);
      await getPrisma().quoteItem.update({
        where: { id: expiredItem.id },
        data: { grossUnitPrice: 54565.5, grossTotalPrice: 218262, unitPrice: 54565.5, totalPrice: 218262 },
      });

      const draft = await aQuotation({ number: 123, status: 'DRAFT' });
      await anItem(draft.quote.id, revisionB.id);
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      expect(expectData(res, 200)).toEqual({
        items: [
          {
            part: {
              id: revisionA.id,
              drawingNumber: 'P-450',
              revision: 'A',
              variant: null,
              internalCode: null,
              name: 'Brida ciega 4"',
            },
            quotations: [
              {
                quotationId: expired.quote.id,
                quotationCode: 'COT-120-1',
                quotationStatus: 'EXPIRED',
                quotedAt: '2026-11-12',
                currency: 'ARS',
                exchangeRate: 1380,
                itemId: expiredItem.id,
                itemPosition: 1,
                isComponent: false,
                quantity: 4,
                unitPrice: 54565.5,
                awarded: false,
                costDeviation: null,
                notes: null,
                workOrderId: null,
              },
              {
                quotationId: awarded.quote.id,
                quotationCode: 'COT-98-2',
                quotationStatus: 'AWARDED',
                quotedAt: '2026-09-30',
                currency: 'USD',
                exchangeRate: 1350,
                itemId: awardedItem.id,
                itemPosition: 2,
                isComponent: false,
                quantity: 10,
                unitPrice: 41.2,
                awarded: true,
                costDeviation: null,
                notes: 'Precio especial por volumen.',
                workOrderId: workOrder.id,
              },
            ],
          },
          {
            part: {
              id: revisionB.id,
              drawingNumber: 'P-450',
              revision: 'B',
              variant: 'con chaveta',
              internalCode: null,
              name: 'Brida ciega 4" con chaveta',
            },
            quotations: [],
          },
        ],
      });
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('trae solo cotizaciones emitidas, también las vencidas y las no adjudicadas, y deja afuera el borrador', async () => {
      const part = await partIn();
      const otherPart = await partIn({ drawingNumber: 'P-999' });
      const expired = await aQuotation({ number: 201, status: 'EXPIRED', quotedAt: '2026-08-01' });
      const requoted = await aQuotation({
        number: 201,
        sequence: 2,
        status: 'QUOTED',
        quotedAt: '2026-09-15',
        quoteRequestId: expired.quoteRequest.id,
      });
      const draft = await aQuotation({
        number: 201,
        sequence: 3,
        status: 'DRAFT',
        quoteRequestId: expired.quoteRequest.id,
      });
      const partial = await aQuotation({ number: 202, status: 'PARTIALLY_AWARDED', quotedAt: '2026-07-01' });
      await anItem(expired.quote.id, part.id);
      await anItem(requoted.quote.id, part.id);
      await anItem(draft.quote.id, part.id);
      await anItem(partial.quote.id, part.id);
      const otherItem = await anItem(partial.quote.id, otherPart.id);
      await award(partial.quote.id, [otherItem.id]);
      await createWorkOrder({ quoteItemId: otherItem.id });

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const rows = rowsOf(expectData(res, 200));
      expect(rows.map((row) => [row.quotationCode, row.quotationStatus, row.awarded, row.workOrderId])).toEqual([
        ['COT-201-2', 'QUOTED', false, null],
        ['COT-201-1', 'EXPIRED', false, null],
        ['COT-202-1', 'PARTIALLY_AWARDED', false, null],
      ]);
    });

    it('no trae las piezas ni las cotizaciones del mismo plano en otra fábrica', async () => {
      const { part, quote } = await seedIssuedHistory();
      const otherFactory = await createFactory();
      const otherManager = await createManager({ factoryId: otherFactory.id });
      const otherPart = await partIn({ factoryId: otherFactory.id });
      const foreign = await aQuotation({ number: 301, status: 'QUOTED', manager: otherManager });
      await anItem(foreign.quote.id, otherPart.id);

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const body = expectData(res, 200);
      expect(body.items.map((group: any) => group.part.id)).toEqual([part.id]);
      expect(rowsOf(body).map((row) => row.quotationId)).toEqual([quote.id]);
    });

    it('muestra el componente de un conjunto adjudicado como adjudicado, con la orden de trabajo del conjunto', async () => {
      const componentPart = await partIn();
      const firstPart = await partIn({ drawingNumber: 'P-800' });
      const assemblyPart = await partIn({ drawingNumber: 'P-900' });
      const { quote } = await aQuotation({ number: 98, status: 'AWARDED', quotedAt: '2026-09-30' });
      const firstItem = await anItem(quote.id, firstPart.id);
      const assembly = await anItem(quote.id, assemblyPart.id, 3);
      const component = await createQuoteComponent({
        root: assembly,
        partId: componentPart.id,
        refs,
        quantityPerAssembly: 2,
      });
      await award(quote.id, [firstItem.id, assembly.id]);
      await createWorkOrder({ quoteItemId: firstItem.id });
      const workOrder = await createWorkOrder({ quoteItemId: assembly.id });

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const body = expectData(res, 200);
      expect(body.items.map((group: any) => group.part.id)).toEqual([componentPart.id]);
      expect(rowsOf(body)).toEqual([
        {
          quotationId: quote.id,
          quotationCode: 'COT-98-1',
          quotationStatus: 'AWARDED',
          quotedAt: '2026-09-30',
          currency: 'ARS',
          exchangeRate: 1380,
          itemId: component.id,
          itemPosition: 2,
          isComponent: true,
          quantity: 6,
          unitPrice: null,
          awarded: true,
          costDeviation: null,
          notes: null,
          workOrderId: workOrder.id,
        },
      ]);
    });
  });

  describe('rechazos', () => {
    it('responde 403 FORBIDDEN y sin datos al rol JT', async () => {
      await seedIssuedHistory();
      const jt = await signInAs(app, 'JT');
      const before = await snapshotQuotingDb();

      const res = await jt.get(url(factoryId)).query({ drawing: 'P-450' });

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(res.body.items).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 401 UNAUTHENTICATED y sin datos sin token', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer()).get(url(factoryId)).query({ drawing: 'P-450' });

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(res.body.items).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 FACTORY_NOT_FOUND si la fábrica no existe', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(MISSING_ID)).query({ drawing: 'P-450' });

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 VALIDATION_ERROR a un drawing de solo espacios y guiones, antes de buscar la fábrica', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(MISSING_ID)).query({ drawing: '- -' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'drawing', message: 'Ingresá el número de plano o el código interno.' },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
