import { INestApplication } from '@nestjs/common';

import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import {
  expectNoMoneyKeys,
  WORK_ORDER_COLLECTION_KEYS,
  WORK_ORDER_FACTORY_KEYS,
  WORK_ORDER_KEYS,
  WORK_ORDER_MANAGER_KEYS,
  WORK_ORDER_PART_KEYS,
  WORK_ORDER_QUOTATION_KEYS,
  WORK_ORDER_SUMMARY_KEYS,
} from '../../shared/contract/work-order';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import {
  clearWorkOrderTables,
  createExtraQuotation,
  createOrder,
  createWorkOrderContext,
  quotationCode,
  snapshotWorkOrderDb,
  WorkOrderContext,
} from '../../shared/factories/work-order-db';
import { createWorkOrderStatusChange, WorkOrderStatusName } from '../../shared/factories/work-order.factory';
import { Api, signInAs } from '../../shared/harness/auth';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

/** Base de los ids explícitos: lejos de las secuencias y dentro de un entero de 32 bits. */
const BASE_ID = 1_600_000_000;

/** Hoy es 2026-11-20 (reloj fijo): la entrega pactada vencida es el 18 y la marca, el 19. */
const AGREED_OPEN = '2026-11-25';
const AGREED_LATE = '2026-11-18';
const MARKED_AT = '2026-11-19T06:05:00.000Z';

const day = (n: number) => new Date(`2026-11-${String(n).padStart(2, '0')}T12:00:00.000Z`);

type Key = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';

/**
 * Una orden por día de alta, de la más antigua (A) a la más reciente (J). Los ids van al revés (A tiene el
 * mayor): ordenar por id y ordenar por alta dan listas distintas.
 *
 * Con las no facturadas ni canceladas (A a H): 1 por comprar material (A), 1 por construir (B), 3 en
 * construcción (C, D y E) y 1 demorada (C, con la marca puesta el 19).
 */
const SEEDS: { key: Key; status: WorkOrderStatusName; description: string }[] = [
  { key: 'A', status: 'PENDING_MATERIAL_PURCHASE', description: 'Brida ciega 4"' },
  { key: 'B', status: 'PENDING_CONSTRUCTION', description: 'Eje de transmisión Ø 40' },
  { key: 'C', status: 'IN_CONSTRUCTION', description: 'Eje de transmisión largo' },
  { key: 'D', status: 'IN_CONSTRUCTION', description: 'Eje cónico' },
  { key: 'E', status: 'IN_CONSTRUCTION', description: 'Buje de bronce' },
  { key: 'F', status: 'MATERIAL_ORDERED', description: 'Placa base' },
  { key: 'G', status: 'FINISHED', description: 'Eje de salida' },
  { key: 'H', status: 'DELIVERED', description: 'Soporte' },
  { key: 'I', status: 'INVOICED', description: 'Cople' },
  { key: 'J', status: 'CANCELLED', description: 'Tapa' },
];

const SUMMARY = { pendingMaterialPurchase: 1, pendingConstruction: 1, inConstruction: 3, delayed: 1 };

describe('GET /work-orders', () => {
  let app: INestApplication;
  let jt: Api;
  let ctx: WorkOrderContext;
  const ids = {} as Record<Key, number>;
  let aItemId: number;
  let aQuotation: Awaited<ReturnType<typeof createExtraQuotation>>;

  const idsOf = (keys: Key[]) => keys.map((key) => ids[key]);
  const listed = (body: { items: { id: number }[] }) => body.items.map((item) => item.id);

  beforeAll(async () => {
    app = await startTestApp([CLOCK_OVERRIDE]);
    jt = await signInAs(app, 'JT');
    await clearWorkOrderTables();
    ctx = await createWorkOrderContext(jt.userId);
    aQuotation = await createExtraQuotation(ctx);

    for (const [index, seed] of SEEDS.entries()) {
      const id = BASE_ID + (SEEDS.length - index) * 10;
      ids[seed.key] = id;
      const delayed = seed.key === 'C' || seed.key === 'G';
      const created = await createOrder(ctx, {
        id,
        status: seed.status,
        createdAt: day(index + 1),
        description: seed.description,
        // G se entregó tarde: conserva la marca aunque ya no esté en un estado abierto.
        agreedDeliveryDate: seed.key === 'G' ? '2026-11-15' : delayed ? AGREED_LATE : AGREED_OPEN,
        delayedAt: delayed ? new Date(MARKED_AT) : null,
        quoteId: seed.key === 'A' ? aQuotation.quote.id : undefined,
      });
      if (seed.key === 'A') aItemId = created.item.id;
    }
    await createWorkOrderStatusChange({
      id: BASE_ID + 900,
      workOrderId: ids.G,
      from: 'IN_CONSTRUCTION',
      to: 'FINISHED',
      changedAt: new Date('2026-11-18T15:00:00.000Z'),
      userId: jt.userId,
    });
  });

  afterAll(async () => {
    await clearWorkOrderTables();
    await stopTestApp();
  });

  describe('sin parámetros ni filtros', () => {
    it('trae las no facturadas ni canceladas, de la más reciente a la más antigua, con la paginación por defecto', async () => {
      const res = await jt.get('/work-orders');

      const body = expectData(res, 200);
      expect(listed(body)).toEqual(idsOf(['H', 'G', 'F', 'E', 'D', 'C', 'B', 'A']));
      expect(body.items.map((item: { status: string }) => item.status)).not.toContain('INVOICED');
      expect(body.items.map((item: { status: string }) => item.status)).not.toContain('CANCELLED');
      expect(body).toMatchObject({ total: 8, page: 1, limit: 20 });
    });

    it('devuelve cada elemento con la forma exacta del recurso y sin importes', async () => {
      const res = await jt.get('/work-orders');

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(WORK_ORDER_COLLECTION_KEYS);
      expect(Object.keys(body.summary).sort()).toEqual(WORK_ORDER_SUMMARY_KEYS);
      for (const item of body.items) {
        expect(Object.keys(item).sort()).toEqual(WORK_ORDER_KEYS);
        expect(Object.keys(item.quotation).sort()).toEqual(WORK_ORDER_QUOTATION_KEYS);
        expect(Object.keys(item.factory).sort()).toEqual(WORK_ORDER_FACTORY_KEYS);
        expect(Object.keys(item.manager).sort()).toEqual(WORK_ORDER_MANAGER_KEYS);
        expect(Object.keys(item.part).sort()).toEqual(WORK_ORDER_PART_KEYS);
      }
      expectNoMoneyKeys(body);

      const a = body.items.find((item: { id: number }) => item.id === ids.A);
      expect(a).toEqual({
        id: ids.A,
        code: `OT-${ids.A}`,
        status: 'PENDING_MATERIAL_PURCHASE',
        delayed: false,
        delayedAt: null,
        delayDays: 0,
        description: 'Brida ciega 4"',
        quantity: 5,
        agreedDeliveryDate: AGREED_OPEN,
        createdAt: day(1).toISOString(),
        quotation: { id: aQuotation.quote.id, code: quotationCode(aQuotation), itemId: aItemId, itemPosition: 1 },
        factory: { id: String(ctx.factory.id), legalName: ctx.factory.name, code: ctx.factory.code },
        manager: {
          factoryId: String(ctx.manager.factoryId),
          id: String(ctx.manager.id),
          firstName: ctx.manager.name,
          lastName: ctx.manager.lastName,
        },
        part: {
          id: ctx.part.id,
          drawingNumber: 'ZZOT-PL-1',
          revision: 'A',
          variant: null,
          internalCode: null,
          name: 'Eje de transmisión',
        },
      });
    });

    it.each<[string, Key[]]>([
      ['status=IN_CONSTRUCTION', ['E', 'D', 'C']],
      ['search=eje', ['G', 'D', 'C', 'B']],
      ['search=EJE', ['G', 'D', 'C', 'B']],
      ['search=transmision', ['C', 'B']],
      ['status=IN_CONSTRUCTION&search=eje', ['D', 'C']],
      ['order=asc', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']],
    ])('con %s devuelve solo lo que corresponde, en su orden', async (query, expected) => {
      const res = await jt.get(`/work-orders?${query}`);

      expect(listed(expectData(res, 200))).toEqual(idsOf(expected));
    });

    it('los indicadores cuentan las abiertas y la demorada, sobre todas las órdenes', async () => {
      const res = await jt.get('/work-orders');

      expect(expectData(res, 200).summary).toEqual(SUMMARY);
    });
  });

  describe('con delayed, limit y page', () => {
    it('delayed=true y delayed=false se reparten la lista que se vería sin delayed', async () => {
      const all = expectData(await jt.get('/work-orders'), 200);

      const late = expectData(await jt.get('/work-orders?delayed=true'), 200);
      const onTime = expectData(await jt.get('/work-orders?delayed=false'), 200);

      expect(listed(late)).toEqual(idsOf(['C']));
      expect(listed(onTime)).toEqual(idsOf(['H', 'G', 'F', 'E', 'D', 'B', 'A']));
      expect([...listed(late), ...listed(onTime)].sort()).toEqual(listed(all).sort());
      expect(late.total).toBe(1);
      expect(onTime.total).toBe(7);
      // Una finalizada que se entregó tarde conserva la marca, pero no cuenta como demorada.
      expect(onTime.items.find((item: { id: number }) => item.id === ids.G)).toMatchObject({
        status: 'FINISHED',
        delayed: true,
      });
    });

    it('limit y page recortan la lista, con el total de todas las páginas y los indicadores de todas las órdenes', async () => {
      const unfiltered = expectData(await jt.get('/work-orders?limit=3&page=2'), 200);
      const filtered = expectData(await jt.get('/work-orders?limit=2&page=2&status=IN_CONSTRUCTION'), 200);

      expect(listed(unfiltered)).toEqual(idsOf(['E', 'D', 'C']));
      expect(unfiltered).toMatchObject({ total: 8, page: 2, limit: 3, summary: SUMMARY });
      // Con el filtro hay 3 (E, D, C): la página 2 de 2 trae la última, y los indicadores no cambian.
      expect(listed(filtered)).toEqual(idsOf(['C']));
      expect(filtered).toMatchObject({ total: 3, page: 2, limit: 2, summary: SUMMARY });
    });

    it.each<[string, { items: number; total: number; page: number; limit: number }]>([
      ['limit=100', { items: 8, total: 8, page: 1, limit: 100 }],
      [`search=${'a'.repeat(120)}`, { items: 0, total: 0, page: 1, limit: 20 }],
      ['page=9007199254740991', { items: 0, total: 8, page: 9007199254740991, limit: 20 }],
    ])('acepta el borde %s', async (query, expected) => {
      const res = await jt.get(`/work-orders?${query}`);

      const body = expectData(res, 200);
      expect(body.items).toHaveLength(expected.items);
      expect(body).toMatchObject({ total: expected.total, page: expected.page, limit: expected.limit });
      expect(body.summary).toEqual(SUMMARY);
    });
  });

  describe('con parámetros inválidos', () => {
    it.each([
      ['page=0', 'page'],
      ['page=abc', 'page'],
      ['limit=0', 'limit'],
      ['limit=101', 'limit'],
      ['status=UNKNOWN', 'status'],
      ['delayed=yes', 'delayed'],
      ['delayed=1', 'delayed'],
      [`search=${'a'.repeat(121)}`, 'search'],
      ['order=up', 'order'],
      ['unknown=1', 'unknown'],
    ])('rechaza %s con 400 VALIDATION_ERROR sobre el campo y no cambia la base', async (query, field) => {
      const before = await snapshotWorkOrderDb();

      const res = await jt.get(`/work-orders?${query}`);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field, message: expect.any(String) }]);
      expect(await snapshotWorkOrderDb()).toEqual(before);
    });
  });
});
