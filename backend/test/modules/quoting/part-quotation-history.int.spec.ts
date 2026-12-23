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

const EMPTY_DRAWING_MESSAGE = 'Ingresá el número de plano o el código interno.';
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
  notes?: string | null;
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

  const url = (id: number | string) => `/factories/${id}/parts/history`;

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

  /** Una pieza P-450 con una cotización emitida: lo mínimo para que un rechazo tenga algo que no mostrar. */
  async function seedIssuedHistory() {
    const part = await partIn();
    const { quote } = await aQuotation({ number: 300, status: 'QUOTED' });
    await anItem(quote.id, part.id);
    return { part, quote };
  }

  const rowsOf = (body: any): any[] => body.items.flatMap((group: { quotations: any[] }) => group.quotations);

  describe('contenido del historial', () => {
    it('devuelve sin paginar un grupo por pieza del plano, con cada cotización emitida y sus datos, sin escribir nada', async () => {
      const revisionA = await partIn({ revision: 'A', name: 'Brida ciega 4"' });
      const revisionB = await partIn({ revision: 'B', variant: 'con chaveta', name: 'Brida ciega 4" con chaveta' });
      const otherPart = await partIn({ drawingNumber: 'P-999' });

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
      await award(awarded.quote.id, [firstItem.id, awardedItem.id]);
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

    it.each(['P-45', 'P-4500'])('compara el número completo: con %s no trae el plano P-450', async (drawing) => {
      await seedIssuedHistory();

      const res = await ec.get(url(factoryId)).query({ drawing });

      expect(expectData(res, 200)).toEqual({ items: [] });
    });
  });

  describe('estado, adjudicación y observaciones', () => {
    it.each<[QuotationStatusName, boolean]>([
      ['QUOTED', false],
      ['EXPIRED', false],
      ['AWARDED', true],
      ['PARTIALLY_AWARDED', true],
    ])('informa una cotización %s con awarded en %s', async (status, awarded) => {
      const part = await partIn();
      const { quote } = await aQuotation({ number: 400, status });
      const item = await anItem(quote.id, part.id);
      if (status === 'PARTIALLY_AWARDED') {
        await anItem(quote.id, (await partIn({ drawingNumber: 'P-999' })).id);
      }
      let workOrderId: number | null = null;
      if (awarded) {
        await award(quote.id, [item.id]);
        workOrderId = (await createWorkOrder({ quoteItemId: item.id })).id;
      }

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const rows = rowsOf(expectData(res, 200));
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ quotationStatus: status, awarded, workOrderId });
    });

    it('informa la orden de trabajo del ítem que generó una y null en el que no', async () => {
      const part = await partIn();
      const awarded = await aQuotation({ number: 98, status: 'AWARDED', quotedAt: '2026-09-30' });
      const expired = await aQuotation({ number: 120, status: 'EXPIRED', quotedAt: '2026-11-12' });
      const awardedItem = await anItem(awarded.quote.id, part.id);
      await anItem(expired.quote.id, part.id);
      await award(awarded.quote.id, [awardedItem.id]);
      const workOrder = await createWorkOrder({ quoteItemId: awardedItem.id });

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const rows = rowsOf(expectData(res, 200));
      expect(rows.map((row) => [row.quotationCode, row.workOrderId])).toEqual([
        ['COT-120-1', null],
        ['COT-98-1', workOrder.id],
      ]);
    });

    it('muestra el componente de un conjunto adjudicado como adjudicado, con la orden de trabajo del conjunto', async () => {
      const componentPart = await partIn();
      const firstPart = await partIn({ drawingNumber: 'P-800' });
      const assemblyPart = await partIn({ drawingNumber: 'P-900' });
      const { quote } = await aQuotation({ number: 98, status: 'AWARDED', quotedAt: '2026-09-30' });
      const firstItem = await anItem(quote.id, firstPart.id);
      const assembly = await anItem(quote.id, assemblyPart.id, 3);
      await createQuoteComponent({ root: assembly, partId: componentPart.id, refs, quantityPerAssembly: 2 });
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
          // El contrato no dice si es el id del componente o el del conjunto.
          itemId: expect.any(Number),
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

    it.each<[string, string | null]>([
      ['con observaciones propias', 'Precio especial por volumen.'],
      ['sin observaciones', null],
    ])('trae las observaciones de la cotización y no las de su orden de compra (%s)', async (_case, notes) => {
      const part = await partIn();
      const { quote } = await aQuotation({ number: 98, status: 'AWARDED', notes });
      const item = await anItem(quote.id, part.id);
      await award(quote.id, [item.id], 'Aprobado por WhatsApp.');
      await createWorkOrder({ quoteItemId: item.id });

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450' });

      const rows = rowsOf(expectData(res, 200));
      expect(rows.map((row) => row.notes)).toEqual([notes]);
    });
  });

  describe('sesión y permisos', () => {
    it.each([[['EC']], [['EC', 'JT']]])('permite la consulta con los roles %j', async (roles) => {
      const { quote } = await seedIssuedHistory();
      const api = await signInAs(app, ...roles);

      const res = await api.get(url(factoryId)).query({ drawing: 'P-450' });

      expect(rowsOf(expectData(res, 200)).map((row) => row.quotationId)).toEqual([quote.id]);
    });

    it.each(['JT', 'ERP', 'AT', 'ER', 'AS'])('responde 403 FORBIDDEN y sin datos al rol %s', async (role) => {
      await seedIssuedHistory();
      const api = await signInAs(app, role);
      const before = await snapshotQuotingDb();

      const res = await api.get(url(factoryId)).query({ drawing: 'P-450' });

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(res.body.details).toBeUndefined();
      expect(res.body.items).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    const unauthenticated: Array<[string, () => Promise<string | undefined>]> = [
      ['sin token', async () => undefined],
      [
        'con un token adulterado',
        async () => {
          const [header, payload] = (await signInAs(app, 'EC')).accessToken.split('.');
          return `Bearer ${header}.${payload}.firma-adulterada`;
        },
      ],
      [
        'con la sesión cerrada',
        async () => {
          const session = await signInAs(app, 'EC');
          await getPrisma().userSession.update({
            where: { id: session.sessionId },
            data: { endedAt: new Date(), endReason: 'MANUAL' },
          });
          return `Bearer ${session.accessToken}`;
        },
      ],
      [
        'con el usuario dado de baja',
        async () => {
          const session = await signInAs(app, 'EC');
          await getPrisma().user.update({ where: { id: session.userId }, data: { isActive: false } });
          return `Bearer ${session.accessToken}`;
        },
      ],
    ];

    it.each(unauthenticated)('responde 401 UNAUTHENTICATED y sin datos %s', async (_case, authorize) => {
      await seedIssuedHistory();
      const authorization = await authorize();
      const before = await snapshotQuotingDb();

      const pending = request(app.getHttpServer()).get(url(factoryId)).query({ drawing: 'P-450' });
      if (authorization) pending.set('Authorization', authorization);
      const res = await pending;

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(res.body.items).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('validación de la consulta', () => {
    it.each<[string, 'existente' | 'inexistente', Record<string, string>, unknown]>([
      ['sin drawing', 'existente', {}, expect.any(String)],
      ['con un drawing de 61 caracteres', 'existente', { drawing: 'P'.repeat(61) }, expect.any(String)],
      ['con un drawing de solo espacios', 'existente', { drawing: '   ' }, EMPTY_DRAWING_MESSAGE],
      ['con un drawing de solo espacios y guiones', 'existente', { drawing: '- -' }, EMPTY_DRAWING_MESSAGE],
      [
        'con un drawing de solo espacios y guiones y una fábrica inexistente',
        'inexistente',
        { drawing: '- -' },
        EMPTY_DRAWING_MESSAGE,
      ],
    ])('responde 400 VALIDATION_ERROR %s', async (_case, factory, query, message) => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(factory === 'existente' ? factoryId : MISSING_ID)).query(query);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field: 'drawing', message }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('acepta un drawing de 60 caracteres', async () => {
      const drawing = `P-${'1'.repeat(58)}`;
      const part = await partIn({ drawingNumber: drawing });

      const res = await ec.get(url(factoryId)).query({ drawing });

      const body = expectData(res, 200);
      expect(body.items.map((group: any) => group.part.id)).toEqual([part.id]);
    });

    it('responde 400 VALIDATION_ERROR a un parámetro de consulta no declarado', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(factoryId)).query({ drawing: 'P-450', revision: 'A' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field: 'revision', message: expect.any(String) }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 INVALID_PATH_PARAMETER si factoryId no es un entero', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url('abc')).query({ drawing: 'P-450' });

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 FACTORY_NOT_FOUND si la fábrica no existe', async () => {
      await seedIssuedHistory();
      const before = await snapshotQuotingDb();

      const res = await ec.get(url(MISSING_ID)).query({ drawing: 'P-450' });

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
