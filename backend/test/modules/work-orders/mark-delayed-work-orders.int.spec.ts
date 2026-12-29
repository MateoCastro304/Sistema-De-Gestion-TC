import { INestApplication } from '@nestjs/common';

import { MarkDelayedWorkOrders } from '../../../src/subsystems/work-orders/core/application/use-cases/mark-delayed-work-orders.use-case';
import { expectData } from '../../shared/contract/envelopes';
import {
  WORK_ORDER_COLLECTION_KEYS,
  WORK_ORDER_DETAIL_KEYS,
  WORK_ORDER_KEYS,
  WORK_ORDER_SUMMARY_KEYS,
} from '../../shared/contract/work-order';
import {
  clearWorkOrderTables,
  createOrder,
  createWorkOrderContext,
  snapshotWorkOrderDb,
  WorkOrderContext,
} from '../../shared/factories/work-order-db';
import {
  clearWorkOrders,
  createWorkOrderStatusChange,
  WorkOrderStatusName,
} from '../../shared/factories/work-order.factory';
import {
  bindFailingWorkOrderRepository,
  FailingWorkOrderRepository,
  failingWorkOrderRepositoryOverride,
} from '../../shared/fakes/failing-work-order-repository.fake';
import { clockOverride, MutableClock } from '../../shared/fakes/mutable-clock.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

/** Base de los ids explícitos: lejos de las secuencias y dentro de un entero de 32 bits. */
const BASE_ID = 1_610_000_000;

/** Lunes. El control del 22 es el primero que la encuentra vencida. */
const AGREED = '2026-12-21';

/** Instante de la corrida de las 00:05 de Córdoba de cada día. */
const RUN_22 = new Date('2026-12-22T03:05:00.000Z');
const RUN_23 = new Date('2026-12-23T03:05:00.000Z');

type Snapshot = Awaited<ReturnType<typeof snapshotWorkOrderDb>>;

/** La base tal como estaba, salvo la fecha de la marca de las órdenes dadas. */
const withMarks = (before: Snapshot, ids: number[], delayedAt: Date): Snapshot => ({
  ...before,
  workOrders: before.workOrders.map((order) => (ids.includes(order.id) ? { ...order, delayedAt } : order)),
});

describe('MarkDelayedWorkOrders', () => {
  let app: INestApplication;
  let jt: Api;
  let ctx: WorkOrderContext;
  const clock = new MutableClock();
  const repository = new FailingWorkOrderRepository();

  beforeAll(async () => {
    app = await startTestApp([clockOverride(clock), failingWorkOrderRepositoryOverride(repository)]);
    bindFailingWorkOrderRepository(app);
    jt = await signInAs(app, 'JT');
    await clearWorkOrderTables();
    ctx = await createWorkOrderContext(jt.userId);
  });

  afterAll(async () => {
    await clearWorkOrderTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearWorkOrders();
    repository.failingIds.clear();
  });

  const run = (day: string) => {
    clock.setToday(day);
    return app.get(MarkDelayedWorkOrders).execute();
  };

  /** Una orden sin marca, con su ítem. */
  async function seed(id: number, status: WorkOrderStatusName, agreedDeliveryDate = AGREED) {
    await createOrder(ctx, { id, status, agreedDeliveryDate, createdAt: new Date('2026-12-14T13:20:00.000Z') });
    return id;
  }

  it('marca las de los cuatro estados abiertos y conserva su estado y su historial', async () => {
    const statuses: WorkOrderStatusName[] = [
      'PENDING_MATERIAL_PURCHASE',
      'MATERIAL_ORDERED',
      'PENDING_CONSTRUCTION',
      'IN_CONSTRUCTION',
    ];
    const ids: number[] = [];
    for (const [index, status] of statuses.entries()) {
      const id = await seed(BASE_ID + index + 1, status);
      await createWorkOrderStatusChange({
        id: BASE_ID + 900 + index,
        workOrderId: id,
        from: null,
        to: status,
        changedAt: new Date('2026-12-14T13:20:00.000Z'),
        userId: jt.userId,
      });
      ids.push(id);
    }
    clock.setToday('2026-12-22');
    const detailBefore = expectData(await jt.get(`/work-orders/${ids[3]}`), 200);
    const before = await snapshotWorkOrderDb();

    const outcome = await run('2026-12-22');

    expect(outcome).toEqual({ marked: 4, failed: 0 });
    expect(await snapshotWorkOrderDb()).toEqual(withMarks(before, ids, RUN_22));

    const detail = expectData(await jt.get(`/work-orders/${ids[3]}`), 200);
    expect(Object.keys(detail).sort()).toEqual(WORK_ORDER_DETAIL_KEYS);
    expect(detail).toMatchObject({
      status: 'IN_CONSTRUCTION',
      delayed: true,
      delayedAt: RUN_22.toISOString(),
      delayDays: 1,
    });
    expect(detail.history).toHaveLength(1);
    expect(detail.history).toEqual(detailBefore.history);
  });

  it('repetir el control conserva la fecha de la marca y no escribe nada más', async () => {
    const id = await seed(BASE_ID + 11, 'IN_CONSTRUCTION');
    const before = await snapshotWorkOrderDb();
    expect(await run('2026-12-22')).toEqual({ marked: 1, failed: 0 });
    const marked = await snapshotWorkOrderDb();
    expect(marked).toEqual(withMarks(before, [id], RUN_22));

    const sameDay = await run('2026-12-22');

    expect(sameDay).toEqual({ marked: 0, failed: 0 });
    expect(await snapshotWorkOrderDb()).toEqual(marked);

    const nextDay = await run('2026-12-23');

    expect(nextDay).toEqual({ marked: 0, failed: 0 });
    expect(await snapshotWorkOrderDb()).toEqual(marked);
  });

  it('una corrida omitida se recupera en la siguiente', async () => {
    const overdue = await seed(BASE_ID + 21, 'IN_CONSTRUCTION');
    // Vence el día de la corrida: todavía no está demorada.
    await seed(BASE_ID + 22, 'IN_CONSTRUCTION', '2026-12-23');
    const before = await snapshotWorkOrderDb();

    const outcome = await run('2026-12-23');

    expect(outcome).toEqual({ marked: 1, failed: 0 });
    expect(await snapshotWorkOrderDb()).toEqual(withMarks(before, [overdue], RUN_23));
  });

  it('si una falla, marca las demás y la procesa en la corrida siguiente', async () => {
    const first = await seed(BASE_ID + 31, 'PENDING_MATERIAL_PURCHASE', '2026-12-18');
    const failing = await seed(BASE_ID + 32, 'PENDING_CONSTRUCTION', '2026-12-19');
    const last = await seed(BASE_ID + 33, 'IN_CONSTRUCTION');
    repository.failingIds.add(failing);
    const before = await snapshotWorkOrderDb();

    const outcome = await run('2026-12-22');

    expect(outcome).toEqual({ marked: 2, failed: 1 });
    const afterFailure = await snapshotWorkOrderDb();
    expect(afterFailure).toEqual(withMarks(before, [first, last], RUN_22));

    repository.failingIds.clear();
    const retry = await run('2026-12-23');

    expect(retry).toEqual({ marked: 1, failed: 0 });
    expect(await snapshotWorkOrderDb()).toEqual(withMarks(afterFailure, [failing], RUN_23));
  });

  it('la orden marcada se ve demorada en `GET /work-orders` y cuenta en `summary.delayed`', async () => {
    const building = await seed(BASE_ID + 41, 'IN_CONSTRUCTION');
    const pending = await seed(BASE_ID + 42, 'PENDING_CONSTRUCTION');
    const onTime = await seed(BASE_ID + 43, 'PENDING_MATERIAL_PURCHASE', '2026-12-28');
    expect(await run('2026-12-22')).toEqual({ marked: 2, failed: 0 });
    clock.setToday('2026-12-23');
    const before = await snapshotWorkOrderDb();
    const summary = { pendingMaterialPurchase: 1, pendingConstruction: 1, inConstruction: 1, delayed: 2 };

    const res = await jt.get('/work-orders');
    const filtered = await jt.get('/work-orders?status=PENDING_MATERIAL_PURCHASE');

    const body = expectData(res, 200);
    expect(Object.keys(body).sort()).toEqual(WORK_ORDER_COLLECTION_KEYS);
    expect(Object.keys(body.summary).sort()).toEqual(WORK_ORDER_SUMMARY_KEYS);
    expect(body.summary).toEqual(summary);
    expect(body.total).toBe(3);
    const itemOf = (id: number) => body.items.find((item: { id: number }) => item.id === id);
    for (const item of body.items) expect(Object.keys(item).sort()).toEqual(WORK_ORDER_KEYS);
    const late = { delayed: true, delayedAt: RUN_22.toISOString(), delayDays: 2 };
    expect(itemOf(building)).toMatchObject({ status: 'IN_CONSTRUCTION', ...late });
    expect(itemOf(pending)).toMatchObject({ status: 'PENDING_CONSTRUCTION', ...late });
    expect(itemOf(onTime)).toMatchObject({
      status: 'PENDING_MATERIAL_PURCHASE',
      delayed: false,
      delayedAt: null,
      delayDays: 0,
    });

    // Los indicadores son sobre todas las órdenes, con o sin filtros.
    const filteredBody = expectData(filtered, 200);
    expect(filteredBody.total).toBe(1);
    expect(filteredBody.summary).toEqual(summary);
    expect(await snapshotWorkOrderDb()).toEqual(before);
  });
});
