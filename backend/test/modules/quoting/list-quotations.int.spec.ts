import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createAssembly, createSubassembly } from '../../shared/factories/assembly.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { addItemWithPart, createQuotationRecord, userSummary } from '../../shared/factories/quotation-query.factory';
import { clearQuotingTables, snapshotQuotingDb } from '../../shared/factories/quoting-db';

type Created = Awaited<ReturnType<typeof createQuotationRecord>>;
type Context = {
  factory: Awaited<ReturnType<typeof createFactory>>;
  manager: Awaited<ReturnType<typeof createManager>>;
};

const ITEM_KEYS = [
  'code',
  'currency',
  'expiresAt',
  'factory',
  'finalPrice',
  'id',
  'itemCount',
  'manager',
  'request',
  'responsible',
  'status',
];

describe('GET /quotations', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp();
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

  async function newContext(code?: string): Promise<Context> {
    const factory = await createFactory(code ? { code } : {});
    const manager = await createManager({ factoryId: factory.id });
    return { factory, manager };
  }

  async function quotation(ctx: Context, overrides: Partial<Parameters<typeof createQuotationRecord>[0]> = {}) {
    return createQuotationRecord({
      manager: { factoryId: ctx.factory.id, id: ctx.manager.id },
      assignedUserId: api.userId,
      ...overrides,
    });
  }

  /** Elemento de la lista tal como lo define el contrato. */
  async function expectedItem(
    ctx: Context,
    created: Created,
    extra: { itemCount: number; finalPrice: number | null; expiresAt: string | null },
  ) {
    const { quote, quoteRequest } = created;
    const status = await getStatusName(quote.statusId);
    return {
      id: quote.id,
      code: `COT-${quoteRequest.number}-${quote.sequence}`,
      status,
      request: {
        id: quoteRequest.id,
        code: `COT-${quoteRequest.number}`,
        requestDate: quoteRequest.requestDate.toISOString().slice(0, 10),
        description: quoteRequest.description,
      },
      manager: {
        factoryId: String(ctx.manager.factoryId),
        id: String(ctx.manager.id),
        firstName: ctx.manager.name,
        lastName: ctx.manager.lastName,
      },
      factory: { id: String(ctx.factory.id), legalName: ctx.factory.name, code: ctx.factory.code },
      responsible: await userSummary(quote.responsibleUserId),
      currency: 'ARS',
      itemCount: extra.itemCount,
      finalPrice: extra.finalPrice,
      expiresAt: extra.expiresAt,
    };
  }

  async function getStatusName(id: number): Promise<QuotationStatusName> {
    const row = await getPrisma().status.findUniqueOrThrow({ where: { id } });
    return row.name as QuotationStatusName;
  }

  const ids = (body: { items: Array<{ id: number }> }) => body.items.map((item) => item.id).sort((a, b) => a - b);
  const sorted = (values: number[]) => [...values].sort((a, b) => a - b);

  describe('orden y paginación', () => {
    it('sin filtros devuelve todas, borradores incluidos, de la fecha más reciente a la más antigua, con desempate y todos los campos', async () => {
      const ctx = await newContext();
      const oldDraft = await quotation(ctx, { number: 900_001, requestDate: '2026-11-10' });
      const recentQuoted = await quotation(ctx, { number: 900_002, requestDate: '2026-11-20', status: 'QUOTED' });
      await addItemWithPart({
        quoteId: recentQuoted.quote.id,
        refs,
        factoryId: ctx.factory.id,
        createdByUserId: api.userId,
        part: { drawingNumber: 'P-100' },
      });
      const sameDateFirst = await quotation(ctx, { number: 900_003, requestDate: '2026-11-10' });
      const sameDateSecond = await quotation(ctx, {
        quoteRequestId: sameDateFirst.quoteRequest.id,
        sequence: 2,
      });
      const sameDateHigherNumber = await quotation(ctx, { number: 900_004, requestDate: '2026-11-10' });
      await addItemWithPart({
        quoteId: sameDateHigherNumber.quote.id,
        refs,
        factoryId: ctx.factory.id,
        createdByUserId: api.userId,
        part: { drawingNumber: 'P-200' },
      });

      const res = await api.get('/quotations');

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['items', 'limit', 'page', 'total']);
      expect(body).toMatchObject({ total: 5, page: 1, limit: 20 });
      body.items.forEach((item: object) => expect(Object.keys(item).sort()).toEqual(ITEM_KEYS));
      expect(body.items).toEqual([
        await expectedItem(ctx, recentQuoted, { itemCount: 1, finalPrice: 15000, expiresAt: '2026-12-31' }),
        await expectedItem(ctx, sameDateHigherNumber, { itemCount: 1, finalPrice: 15000, expiresAt: null }),
        await expectedItem(ctx, sameDateSecond, { itemCount: 0, finalPrice: null, expiresAt: null }),
        await expectedItem(ctx, sameDateFirst, { itemCount: 0, finalPrice: null, expiresAt: null }),
        await expectedItem(ctx, oldDraft, { itemCount: 0, finalPrice: null, expiresAt: null }),
      ]);
    });

    it('pagina por defecto en 20 y devuelve la segunda página con el total de las que cumplen', async () => {
      const ctx = await newContext();
      const created: Created[] = [];
      for (let day = 1; day <= 25; day += 1) {
        created.push(await quotation(ctx, { requestDate: `2026-10-${String(day).padStart(2, '0')}` }));
      }
      const newestFirst = created.map((c) => c.quote.id).reverse();

      const defaultPage = expectData(await api.get('/quotations'), 200);
      const secondPage = expectData(await api.get('/quotations').query({ page: 2, limit: 10 }), 200);

      expect(defaultPage).toMatchObject({ total: 25, page: 1, limit: 20 });
      expect(defaultPage.items.map((i: { id: number }) => i.id)).toEqual(newestFirst.slice(0, 20));
      expect(secondPage).toMatchObject({ total: 25, page: 2, limit: 10 });
      expect(secondPage.items.map((i: { id: number }) => i.id)).toEqual(newestFirst.slice(10, 20));
    });
  });

  describe('filtros', () => {
    it('filtra por fábrica y por encargado dentro de la fábrica', async () => {
      const first = await newContext();
      const secondManager = await createManager({ factoryId: first.factory.id });
      const other = await newContext();
      const q1 = await quotation(first);
      const q2 = await quotation({ ...first, manager: secondManager });
      await quotation(other);

      const byFactory = expectData(await api.get('/quotations').query({ factoryId: first.factory.id }), 200);
      const byManager = expectData(
        await api.get('/quotations').query({ factoryId: first.factory.id, managerId: secondManager.id }),
        200,
      );

      expect(ids(byFactory)).toEqual(sorted([q1.quote.id, q2.quote.id]));
      expect(byFactory.total).toBe(2);
      expect(ids(byManager)).toEqual([q2.quote.id]);
      expect(byManager.total).toBe(1);
    });

    it('filtra por número de plano o código interno sin distinguir mayúsculas, espacios ni guiones, en cualquier revisión', async () => {
      const ctx = await newContext('OXY');
      const withItem = async (part: Parameters<typeof addItemWithPart>[0]['part']) => {
        const created = await quotation(ctx);
        await addItemWithPart({
          quoteId: created.quote.id,
          refs,
          factoryId: ctx.factory.id,
          createdByUserId: api.userId,
          part,
        });
        return created.quote.id;
      };
      const revA = await withItem({ drawingNumber: 'P-450', revision: 'A' });
      const revB = await withItem({ drawingNumber: 'P-450', revision: 'B' });
      const longer = await withItem({ drawingNumber: 'P-4501' });
      const other = await withItem({ drawingNumber: 'Z-999' });
      const internal1 = await withItem({ internalSequence: 1, factoryCode: 'OXY' });
      const internal2 = await withItem({ internalSequence: 2, factoryCode: 'OXY' });
      const noItems = (await quotation(ctx)).quote.id;

      const partial = expectData(await api.get('/quotations').query({ drawing: 'p45' }), 200);
      const internal = expectData(await api.get('/quotations').query({ drawing: 'OXY-00' }), 200);

      expect(ids(partial)).toEqual(sorted([revA, revB, longer]));
      expect(ids(internal)).toEqual(sorted([internal1, internal2]));
      for (const variant of ['p450', 'P 450', 'P-450', 'p-4 50']) {
        const res = expectData(await api.get('/quotations').query({ drawing: variant }), 200);
        expect(ids(res)).toEqual(sorted([revA, revB, longer]));
      }
      expect([other, noItems].some((id) => ids(partial).includes(id))).toBe(false);
    });

    it('filtra por cada estado y por el responsable que creó la cotización, no por el asignado', async () => {
      const ctx = await newContext();
      const statuses: QuotationStatusName[] = ['DRAFT', 'QUOTED', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'];
      const byStatus = new Map<QuotationStatusName, number>();
      for (const status of statuses) {
        byStatus.set(status, (await quotation(ctx, { status })).quote.id);
      }
      const creator = await signInAs(app, 'EC');
      const createdByOther = await quotation(ctx, { responsibleUserId: creator.userId, status: 'DRAFT' });

      for (const status of statuses) {
        const res = expectData(await api.get('/quotations').query({ status }), 200);
        const expected = status === 'DRAFT' ? [byStatus.get(status), createdByOther.quote.id] : [byStatus.get(status)];
        expect(ids(res)).toEqual(sorted(expected as number[]));
      }
      const byCreator = expectData(await api.get('/quotations').query({ responsibleId: creator.userId }), 200);
      const byAssignee = expectData(await api.get('/quotations').query({ responsibleId: api.userId }), 200);

      expect(ids(byCreator)).toEqual([createdByOther.quote.id]);
      expect(ids(byAssignee)).toEqual(sorted([...byStatus.values()]));
    });

    it('filtra por descripción sin distinguir mayúsculas ni acentos y por fechas inclusivas, solo desde y solo hasta', async () => {
      const ctx = await newContext();
      const first = await quotation(ctx, { requestDate: '2026-11-01', description: 'Eje de transmisión' });
      const second = await quotation(ctx, { requestDate: '2026-11-15', description: 'Brida ciega' });
      const third = await quotation(ctx, { requestDate: '2026-11-30', description: 'Tapa de inspección' });
      const id = (c: Created) => c.quote.id;

      for (const search of ['eje', 'EJE', 'transmision', 'TRANSMISIÓN']) {
        const res = expectData(await api.get('/quotations').query({ search }), 200);
        expect(ids(res)).toEqual([id(first)]);
      }
      const range = await api.get('/quotations').query({ requestDateFrom: '2026-11-15', requestDateTo: '2026-11-30' });
      const onlyFrom = await api.get('/quotations').query({ requestDateFrom: '2026-11-15' });
      const onlyTo = await api.get('/quotations').query({ requestDateTo: '2026-11-15' });

      expect(ids(expectData(range, 200))).toEqual(sorted([id(second), id(third)]));
      expect(ids(expectData(onlyFrom, 200))).toEqual(sorted([id(second), id(third)]));
      expect(ids(expectData(onlyTo, 200))).toEqual(sorted([id(first), id(second)]));
    });

    it('combina los filtros y, sin coincidencias, devuelve la lista vacía con total 0', async () => {
      const ctx = await newContext();
      const other = await newContext();
      const make = async (c: Context, status: QuotationStatusName, requestDate: string) => {
        const created = await quotation(c, { status, requestDate });
        await addItemWithPart({
          quoteId: created.quote.id,
          refs,
          factoryId: c.factory.id,
          createdByUserId: api.userId,
          part: { drawingNumber: 'P-450', revision: created.quote.id.toString() },
        });
        return created.quote.id;
      };
      const match = await make(ctx, 'QUOTED', '2026-11-10');
      await make(ctx, 'DRAFT', '2026-11-10');
      await make(other, 'QUOTED', '2026-11-10');
      await make(ctx, 'QUOTED', '2026-12-10');

      const combined = expectData(
        await api.get('/quotations').query({
          factoryId: ctx.factory.id,
          status: 'QUOTED',
          drawing: 'p45',
          requestDateFrom: '2026-11-01',
          requestDateTo: '2026-11-30',
        }),
        200,
      );
      const none = expectData(await api.get('/quotations').query({ status: 'AWARDED' }), 200);

      expect(ids(combined)).toEqual([match]);
      expect(combined.total).toBe(1);
      expect(none).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    });
  });

  describe('cantidad de ítems', () => {
    it('cuenta solo los ítems de primer nivel, no los componentes de un conjunto', async () => {
      const ctx = await newContext();
      const created = await quotation(ctx);
      const options = { quoteId: created.quote.id, factoryId: ctx.factory.id, userId: api.userId, refs };
      const { root } = await createAssembly(options);
      await createSubassembly(options, root.id);
      await addItemWithPart({
        quoteId: created.quote.id,
        refs,
        factoryId: ctx.factory.id,
        createdByUserId: api.userId,
        part: { drawingNumber: 'P-900' },
      });

      const res = await api.get('/quotations');

      const body = expectData(res, 200);
      expect(body.items).toEqual([
        await expectedItem(ctx, created, { itemCount: 2, finalPrice: 60000, expiresAt: null }),
      ]);
      expect(await getPrisma().quoteItem.count({ where: { quoteId: created.quote.id } })).toBe(6);
    });
  });

  describe('rechazos y permisos', () => {
    it('rechaza con 400 el rango de fechas invertido sin buscar y sin cambiar la base', async () => {
      const ctx = await newContext();
      await quotation(ctx, { requestDate: '2026-11-20' });
      const before = await snapshotQuotingDb();

      const res = await api.get('/quotations').query({ requestDateFrom: '2026-11-30', requestDateTo: '2026-11-15' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        {
          field: 'requestDateTo',
          message: 'El rango de fechas es inválido: la fecha «desde» es posterior a la fecha «hasta».',
        },
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    const permissionCases: Array<[string, string[] | null, number, string, string]> = [
      ['sin sesión', null, 401, 'Unauthorized', 'UNAUTHENTICATED'],
      ['JT', ['JT'], 403, 'Forbidden', 'FORBIDDEN'],
      ['ER', ['ER'], 403, 'Forbidden', 'FORBIDDEN'],
      ['AT', ['AT'], 403, 'Forbidden', 'FORBIDDEN'],
      ['AS', ['AS'], 403, 'Forbidden', 'FORBIDDEN'],
      ['ERP', ['ERP'], 200, '', ''],
      ['EC', ['EC'], 200, '', ''],
    ];

    it.each(permissionCases)('según la sesión (%s) responde %s', async (_label, roles, status, errorName, code) => {
      const ctx = await newContext();
      await quotation(ctx);

      const res = roles
        ? await (await signInAs(app, ...roles)).get('/quotations')
        : await request(app.getHttpServer()).get('/quotations');

      if (status === 200) {
        const body = expectData(res, 200);
        expect(Object.keys(body).sort()).toEqual(['items', 'limit', 'page', 'total']);
        expect(body.total).toBe(1);
      } else {
        expectErrorCode(res, status, errorName, code);
        expect(res.body.details).toBeUndefined();
      }
    });
  });
});
