import { INestApplication } from '@nestjs/common';

import { PrismaClientProvider } from '../../../src/shared/infrastructure/prisma/prisma-client.provider';
import { PrismaWorkOrderRepository } from '../../../src/subsystems/work-orders/infrastructure/persistence/prisma/prisma-work-order.repository';
import { createCategory } from '../../shared/factories/category.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { createQuotationContext } from '../../shared/factories/quoting-db';
import {
  createWorkOrder,
  createWorkOrderStatusChange,
  StatusRef,
  WorkOrderStatusInput,
  WorkOrderStatusName,
} from '../../shared/factories/work-order.factory';
import { signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const OPEN_STATUSES: WorkOrderStatusName[] = [
  'PENDING_MATERIAL_PURCHASE',
  'MATERIAL_ORDERED',
  'PENDING_CONSTRUCTION',
  'IN_CONSTRUCTION',
];
const ALL_STATUSES: WorkOrderStatusName[] = [...OPEN_STATUSES, 'FINISHED', 'DELIVERED', 'INVOICED', 'CANCELLED'];

const ON_HOLD: StatusRef = { scope: 'WORK_ORDER', name: 'ON_HOLD' };
const QUOTE_DRAFT: StatusRef = { scope: 'QUOTE', name: 'DRAFT' };
const QUOTE_FINISHED: StatusRef = { scope: 'QUOTE', name: 'FINISHED' };

/** Base de los ids explícitos: lejos de las secuencias y dentro de un entero de 32 bits. */
const BASE_ID = 1_500_000_000;
/** Base de los ids de ítem inexistentes de las listas extensas. */
const MISSING_ITEM_ID = 1_000_000_000;

const DELIVERY_DATE = '2026-12-21';
const DELAYED_AT = new Date('2026-12-22T09:00:00.000Z');

const day = (n: number) => new Date(`2026-11-${String(n).padStart(2, '0')}T12:00:00.000Z`);

type OrderSeed = {
  id: number;
  status: WorkOrderStatusInput;
  createdAt: Date;
  delayedAt?: Date;
};

/**
 * El orden de inserción y el de los ids no coinciden con el de alta, y las tres de igual alta
 * entran como 52, 53, 51: solo el criterio pedido puede ordenarlas.
 */
const ORDERS = {
  tieMid: { id: BASE_ID + 52, status: 'IN_CONSTRUCTION', createdAt: day(5) },
  delivered: { id: BASE_ID + 80, status: 'DELIVERED', createdAt: day(7) },
  purchase: { id: BASE_ID + 30, status: 'PENDING_MATERIAL_PURCHASE', createdAt: day(1) },
  cancelled: { id: BASE_ID + 100, status: 'CANCELLED', createdAt: day(9) },
  tieHigh: { id: BASE_ID + 53, status: 'IN_CONSTRUCTION', createdAt: day(5) },
  construction: { id: BASE_ID + 70, status: 'IN_CONSTRUCTION', createdAt: day(4), delayedAt: DELAYED_AT },
  finished: { id: BASE_ID + 20, status: 'FINISHED', createdAt: day(6), delayedAt: DELAYED_AT },
  ordered: { id: BASE_ID + 90, status: 'MATERIAL_ORDERED', createdAt: day(2), delayedAt: DELAYED_AT },
  tieLow: { id: BASE_ID + 51, status: 'IN_CONSTRUCTION', createdAt: day(5) },
  invoiced: { id: BASE_ID + 40, status: 'INVOICED', createdAt: day(8), delayedAt: DELAYED_AT },
  pending: { id: BASE_ID + 10, status: 'PENDING_CONSTRUCTION', createdAt: day(3) },
} satisfies Record<string, OrderSeed>;

const ANOMALOUS = {
  onHold: { id: BASE_ID + 201, status: ON_HOLD, createdAt: day(10) },
  quoteDraft: { id: BASE_ID + 202, status: QUOTE_DRAFT, createdAt: day(10) },
  quoteFinished: { id: BASE_ID + 203, status: QUOTE_FINISHED, createdAt: day(10) },
} satisfies Record<string, OrderSeed>;

type OrderKey = keyof typeof ORDERS;

const ASCENDING: OrderKey[] = [
  'purchase',
  'ordered',
  'pending',
  'construction',
  'tieLow',
  'tieMid',
  'tieHigh',
  'finished',
  'delivered',
  'invoiced',
  'cancelled',
];

type LargeListCase = {
  size: number;
  scenario: string;
  /** Sin valor, la búsqueda no filtra por demora. */
  countsAsDelayed?: boolean;
  order: 'asc' | 'desc';
  limit: number;
  total: number;
  /** Las órdenes esperadas en cada página, desde la primera. */
  pages: OrderKey[][];
};

/** Ids de las órdenes y los cambios que cada prueba de la fecha de corte crea y borra. */
const CUT_ID = BASE_ID + 500;

type CutChange = {
  id: number;
  from: WorkOrderStatusInput;
  to: WorkOrderStatusInput;
  at: Date;
};

type CutOrder = {
  status: WorkOrderStatusName;
  delayedAt?: Date;
  /** En el orden en que se insertan. */
  changes: CutChange[];
};

type CutCase = CutOrder & { scenario: string; frozenAt: Date | null };

const FINISHED_AT = new Date('2026-12-23T14:00:00.000Z');
const CLOSED_AT = new Date('2026-12-28T14:00:00.000Z');

const CUT_CASES: CutCase[] = [
  {
    scenario: 'entregada después de finalizar: vale la entrada en FINISHED',
    status: 'DELIVERED',
    delayedAt: DELAYED_AT,
    changes: [
      { id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: FINISHED_AT },
      { id: CUT_ID + 2, from: 'FINISHED', to: 'DELIVERED', at: CLOSED_AT },
    ],
    frozenAt: FINISHED_AT,
  },
  {
    scenario: 'histórica facturada y sin marca: vale la entrada en FINISHED',
    status: 'INVOICED',
    changes: [
      { id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: new Date('2024-03-04T14:00:00.000Z') },
      { id: CUT_ID + 2, from: 'FINISHED', to: 'DELIVERED', at: new Date('2024-03-11T14:00:00.000Z') },
      { id: CUT_ID + 3, from: 'DELIVERED', to: 'INVOICED', at: new Date('2024-03-18T14:00:00.000Z') },
    ],
    frozenAt: new Date('2024-03-04T14:00:00.000Z'),
  },
  {
    scenario: 'cancelada: vale la cancelación',
    status: 'CANCELLED',
    changes: [{ id: CUT_ID + 1, from: 'PENDING_CONSTRUCTION', to: 'CANCELLED', at: CLOSED_AT }],
    frozenAt: CLOSED_AT,
  },
  {
    scenario: 'dos cambios de corte: vale el primero por fecha, aunque su id sea mayor',
    status: 'CANCELLED',
    changes: [
      { id: CUT_ID + 1, from: 'FINISHED', to: 'CANCELLED', at: CLOSED_AT },
      { id: CUT_ID + 2, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: FINISHED_AT },
    ],
    frozenAt: FINISHED_AT,
  },
  {
    scenario: 'dos cambios de corte al mismo instante, con el id mayor insertado primero',
    status: 'CANCELLED',
    changes: [
      { id: CUT_ID + 2, from: 'FINISHED', to: 'CANCELLED', at: FINISHED_AT },
      { id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: FINISHED_AT },
    ],
    frozenAt: FINISHED_AT,
  },
  {
    scenario: 'con un corte en el historial y estado actual abierto, sin marca',
    status: 'IN_CONSTRUCTION',
    changes: [{ id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: FINISHED_AT }],
    frozenAt: FINISHED_AT,
  },
  {
    scenario: 'abierta y marcada, sin cambios de corte',
    status: 'IN_CONSTRUCTION',
    delayedAt: DELAYED_AT,
    changes: [{ id: CUT_ID + 1, from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION', at: FINISHED_AT }],
    frozenAt: null,
  },
  {
    scenario: 'histórica cerrada y marcada, sin historial',
    status: 'FINISHED',
    delayedAt: DELAYED_AT,
    changes: [],
    frozenAt: null,
  },
  {
    scenario: 'histórica cerrada con historial incompleto: salir de FINISHED no es un corte',
    status: 'DELIVERED',
    delayedAt: DELAYED_AT,
    changes: [{ id: CUT_ID + 1, from: 'FINISHED', to: 'DELIVERED', at: CLOSED_AT }],
    frozenAt: null,
  },
  {
    scenario: 'destino FINISHED de otro alcance: no es un corte',
    status: 'DELIVERED',
    changes: [{ id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: QUOTE_FINISHED, at: FINISHED_AT }],
    frozenAt: null,
  },
];

const idsOf = (keys: OrderKey[]) => keys.map((key) => ORDERS[key].id);
const orderIds = (orders: { getId(): number }[]) => orders.map((order) => order.getId());

/** La suite escribe en la base: solo corre contra el contenedor efímero de Testcontainers. */
function assertEphemeralDatabase(): void {
  const url = new URL(process.env.DATABASE_URL!);
  if (url.username !== 'test' || url.pathname !== '/test') {
    throw new Error('DATABASE_URL no apunta a la base efímera de Testcontainers: la suite no se ejecuta.');
  }
}

describe('PrismaWorkOrderRepository', () => {
  let app: INestApplication | undefined;
  let repository: PrismaWorkOrderRepository;
  let userId: number;
  let refs: ItemRefs | undefined;
  let categoryId: number | undefined;
  let factoryId: number | undefined;
  let createdStatusIds: number[] = [];
  let baseline: Map<string, number>;
  /** Id del ítem de cada orden. */
  const itemIds = {} as Record<OrderKey, number>;
  const anomalousItemIds: number[] = [];

  const ownItemIds = () => [...Object.values(itemIds), ...anomalousItemIds];
  /** Crea otra orden de la misma cotización y devuelve el id de su ítem. */
  let createOrder: (seed: OrderSeed) => Promise<number>;

  /** Crea órdenes con su historial para una sola prueba y las borra al terminar: no alteran las demás. */
  async function withCutOrders(
    orders: CutOrder[],
    run: (created: { id: number; itemId: number }[]) => Promise<void>,
  ): Promise<void> {
    const ids = orders.map((_order, index) => CUT_ID + index);
    try {
      const created: { id: number; itemId: number }[] = [];
      for (const [index, { status, delayedAt, changes }] of orders.entries()) {
        const id = ids[index];
        const itemId = await createOrder({ id, status, delayedAt, createdAt: day(12) });
        for (const change of changes) {
          await createWorkOrderStatusChange({
            // Los ids de cambio se repiten entre órdenes: cada una usa su propia centena.
            id: change.id + index * 100,
            workOrderId: id,
            from: change.from,
            to: change.to,
            changedAt: change.at,
          });
        }
        created.push({ id, itemId });
      }
      await run(created);
    } finally {
      await getPrisma().workOrderStatusChange.deleteMany({ where: { workOrderId: { in: ids } } });
      await getPrisma().workOrder.deleteMany({ where: { id: { in: ids } } });
    }
  }

  /** Inserta los estados que no trae el seed y recuerda cuáles no existían, para borrar solo esos. */
  async function insertStatuses(): Promise<void> {
    const refsToInsert: StatusRef[] = [
      ...ALL_STATUSES.map((name): StatusRef => ({ scope: 'WORK_ORDER', name })),
      ON_HOLD,
      QUOTE_DRAFT,
      QUOTE_FINISHED,
    ];
    for (const { scope, name } of refsToInsert) {
      const where = { scope_name: { scope, name } };
      const existed = await getPrisma().status.findUnique({ where });
      const row = await getPrisma().status.upsert({ where, create: { scope, name }, update: {} });
      if (!existed) createdStatusIds.push(row.id);
    }
  }

  async function seedOrders(): Promise<void> {
    const category = await createCategory({ name: 'Zzot Rubro órdenes' });
    categoryId = category.id;
    const factory = await createFactory({ categoryId, code: 'ZWO', name: 'Zzot Fábrica órdenes', cuit: null });
    factoryId = factory.id;
    const manager = await createManager({ factoryId: factory.id });
    const { quote } = await createQuotationContext(userId, {
      existing: { factoryId: factory.id, managerId: manager.id },
    });
    const part = await createPart({
      factoryId: factory.id,
      createdByUserId: userId,
      drawingNumber: 'ZZOT-PL-1',
    });
    const itemRefs = await createItemRefs();
    refs = itemRefs;

    createOrder = async (seed: OrderSeed) => {
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs: itemRefs });
      await createWorkOrder({ ...seed, quoteItemId: item.id, agreedDeliveryDate: DELIVERY_DATE });
      return item.id;
    };

    for (const [key, seed] of Object.entries(ORDERS)) {
      itemIds[key as OrderKey] = await createOrder(seed);
    }
    for (const seed of Object.values(ANOMALOUS)) {
      anomalousItemIds.push(await createOrder(seed));
    }
  }

  async function seedHistory(): Promise<void> {
    // Las dos del medio comparten instante y entran con el id mayor primero.
    await createWorkOrderStatusChange({
      id: BASE_ID + 10,
      workOrderId: ORDERS.construction.id,
      from: 'PENDING_CONSTRUCTION',
      to: 'IN_CONSTRUCTION',
      changedAt: day(20),
      userId,
    });
    await createWorkOrderStatusChange({
      id: BASE_ID + 22,
      workOrderId: ORDERS.construction.id,
      from: 'MATERIAL_ORDERED',
      to: 'PENDING_CONSTRUCTION',
      changedAt: day(15),
      userId,
      reason: 'Llegó el material',
    });
    await createWorkOrderStatusChange({
      id: BASE_ID + 30,
      workOrderId: ORDERS.construction.id,
      from: null,
      to: 'PENDING_MATERIAL_PURCHASE',
      changedAt: day(4),
    });
    await createWorkOrderStatusChange({
      id: BASE_ID + 21,
      workOrderId: ORDERS.construction.id,
      from: 'PENDING_MATERIAL_PURCHASE',
      to: 'MATERIAL_ORDERED',
      changedAt: day(15),
      userId,
    });
    // De otra orden: no tiene que aparecer en el historial de la anterior.
    await createWorkOrderStatusChange({
      id: BASE_ID + 40,
      workOrderId: ORDERS.purchase.id,
      from: null,
      to: 'PENDING_MATERIAL_PURCHASE',
      changedAt: day(1),
    });

    const anomalousChanges: [OrderKey, WorkOrderStatusInput, WorkOrderStatusInput][] = [
      ['delivered', 'FINISHED', ON_HOLD],
      ['invoiced', 'DELIVERED', QUOTE_FINISHED],
      ['cancelled', ON_HOLD, 'CANCELLED'],
      ['finished', QUOTE_DRAFT, 'FINISHED'],
    ];
    for (const [index, [key, from, to]] of anomalousChanges.entries()) {
      await createWorkOrderStatusChange({
        id: BASE_ID + 301 + index,
        workOrderId: ORDERS[key].id,
        from,
        to,
        changedAt: day(20),
      });
    }
  }

  /** Borra solo lo que creó la suite, hijas primero. Sin un id propio no borra nada de esa tabla. */
  async function deleteSeed(): Promise<void> {
    const prisma = getPrisma();
    if (factoryId !== undefined) {
      const ownQuotes = { quoteRequest: { managerFactoryId: factoryId } };
      const ownOrders = { quoteItem: { quote: ownQuotes } };
      await prisma.workOrderStatusChange.deleteMany({ where: { workOrder: ownOrders } });
      await prisma.workOrder.deleteMany({ where: ownOrders });
      await prisma.quote.deleteMany({ where: ownQuotes });
      await prisma.quoteRequest.deleteMany({ where: { managerFactoryId: factoryId } });
      await prisma.part.deleteMany({ where: { factoryId } });
    }
    if (refs !== undefined) {
      const supplierIds = [
        refs.materialSupplier.id,
        refs.processSupplier.id,
        refs.paintSupplier.id,
        refs.replacementSupplier.id,
      ];
      await prisma.supplier.deleteMany({ where: { id: { in: supplierIds } } });
      await prisma.processType.deleteMany({ where: { id: refs.processType.id } });
      await prisma.material.deleteMany({ where: { id: refs.material.id } });
    }
    if (factoryId !== undefined) {
      await prisma.customer.deleteMany({ where: { factoryId } });
      await prisma.factory.deleteMany({ where: { id: factoryId } });
    }
    if (categoryId !== undefined) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await prisma.status.deleteMany({ where: { id: { in: createdStatusIds } } });
    createdStatusIds = [];
  }

  beforeAll(async () => {
    assertEphemeralDatabase();
    app = await startTestApp();
    repository = new PrismaWorkOrderRepository(app.get(PrismaClientProvider));
    userId = (await signInAs(app, 'JT')).userId;
    await insertStatuses();
    baseline = await repository.countByStatus();
    await seedOrders();
    await seedHistory();
  });

  afterAll(async () => {
    if (!app) return;
    try {
      await deleteSeed();
    } finally {
      await stopTestApp();
    }
  });

  describe('search: filtros', () => {
    it.each<[WorkOrderStatusName[], OrderKey[]]>([
      [['FINISHED'], ['finished']],
      [
        ['PENDING_MATERIAL_PURCHASE', 'CANCELLED'],
        ['purchase', 'cancelled'],
      ],
      [ALL_STATUSES, ASCENDING],
    ])('devuelve solo las órdenes en los estados %j', async (statuses, expected) => {
      const result = await repository.search({ statuses, quoteItemIds: ownItemIds() }, 'asc', {
        page: 1,
        limit: 100,
      });

      expect(orderIds(result.orders)).toEqual(idsOf(expected));
      expect(result.total).toBe(expected.length);
    });

    it('combina el filtro por ítems con el filtro por estados', async () => {
      const quoteItemIds = [itemIds.purchase, itemIds.tieLow, itemIds.cancelled];

      const result = await repository.search({ statuses: ['IN_CONSTRUCTION', 'CANCELLED'], quoteItemIds }, 'asc', {
        page: 1,
        limit: 100,
      });

      expect(orderIds(result.orders)).toEqual(idsOf(['tieLow', 'cancelled']));
      expect(result.total).toBe(2);
    });

    it('no devuelve nada con una lista de ítems vacía', async () => {
      const result = await repository.search({ statuses: ALL_STATUSES, quoteItemIds: [] }, 'asc', {
        page: 1,
        limit: 100,
      });

      expect(result).toEqual({ orders: [], total: 0 });
    });

    it.each<[boolean, OrderKey[]]>([
      [true, ['ordered', 'construction']],
      [false, ['purchase', 'pending', 'tieLow', 'tieMid', 'tieHigh', 'finished', 'delivered', 'invoiced', 'cancelled']],
    ])('separa las demoradas en estados abiertos de su complemento (countsAsDelayed: %s)', async (value, expected) => {
      const result = await repository.search(
        {
          statuses: ALL_STATUSES,
          delay: { countsAsDelayed: value, openStatuses: OPEN_STATUSES },
          quoteItemIds: ownItemIds(),
        },
        'asc',
        { page: 1, limit: 100 },
      );

      expect(orderIds(result.orders)).toEqual(idsOf(expected));
      expect(result.total).toBe(expected.length);
    });

    it('no filtra por ítem cuando no recibe la lista', async () => {
      const stored = await getPrisma().workOrder.count({
        where: { status: { scope: 'WORK_ORDER', name: { in: ALL_STATUSES } } },
      });

      const result = await repository.search({ statuses: ALL_STATUSES }, 'asc', { page: 1, limit: 100 });

      expect(result.total).toBe(stored);
      expect(result.orders).toHaveLength(Math.min(stored, 100));
    });
  });

  describe('search: orden y paginación', () => {
    it.each<['asc' | 'desc', OrderKey[]]>([
      ['asc', ASCENDING],
      ['desc', [...ASCENDING].reverse()],
    ])('ordena por alta y desempata por id en sentido %s', async (order, expected) => {
      const result = await repository.search({ statuses: ALL_STATUSES, quoteItemIds: ownItemIds() }, order, {
        page: 1,
        limit: 100,
      });

      expect(orderIds(result.orders)).toEqual(idsOf(expected));
    });

    it.each<[number, OrderKey[]]>([
      [1, ['construction', 'tieLow']],
      [2, ['tieMid', 'tieHigh']],
    ])('filtra antes de paginar (página %i)', async (page, expected) => {
      const result = await repository.search({ statuses: ['IN_CONSTRUCTION'], quoteItemIds: ownItemIds() }, 'asc', {
        page,
        limit: 2,
      });

      expect(orderIds(result.orders)).toEqual(idsOf(expected));
      expect(result.total).toBe(4);
    });

    it('informa en cada página el total de todas, sin repetir ni saltear órdenes', async () => {
      const filter = { statuses: ALL_STATUSES, quoteItemIds: ownItemIds() };

      const pages: Awaited<ReturnType<PrismaWorkOrderRepository['search']>>[] = [];
      for (const page of [1, 2, 3]) {
        pages.push(await repository.search(filter, 'asc', { page, limit: 4 }));
      }

      expect(pages.map((result) => result.total)).toEqual([11, 11, 11]);
      expect(pages.map((result) => result.orders.length)).toEqual([4, 4, 3]);
      expect(pages.flatMap((result) => orderIds(result.orders))).toEqual(idsOf(ASCENDING));
    });

    it('devuelve una página vacía fuera de rango, con el total', async () => {
      const result = await repository.search({ statuses: ALL_STATUSES, quoteItemIds: ownItemIds() }, 'asc', {
        page: 4,
        limit: 4,
      });

      expect(result).toEqual({ orders: [], total: 11 });
    });

    it.each<LargeListCase>([
      ...[100, 32767, 70000].map((size): LargeListCase => ({
        size,
        scenario: 'solo ítems, ascendente',
        order: 'asc',
        limit: 5,
        total: 11,
        pages: [ASCENDING.slice(0, 5), ASCENDING.slice(5, 10)],
      })),
      {
        size: 70000,
        scenario: 'demoradas, descendente',
        countsAsDelayed: true,
        order: 'desc',
        limit: 1,
        total: 2,
        pages: [['construction'], ['ordered']],
      },
      {
        size: 70000,
        scenario: 'no demoradas, descendente',
        countsAsDelayed: false,
        order: 'desc',
        limit: 5,
        total: 9,
        // Las tres de igual alta quedan partidas entre las dos páginas.
        pages: [
          ['cancelled', 'invoiced', 'delivered', 'finished', 'tieHigh'],
          ['tieMid', 'tieLow', 'pending', 'purchase'],
        ],
      },
    ])(
      'filtra y pagina con una lista de $size ids de ítem ($scenario)',
      async ({ size, countsAsDelayed, order, limit, total, pages }) => {
        const quoteItemIds = Array.from({ length: size }, (_, index) => MISSING_ITEM_ID + index);
        // Los ids reales quedan repartidos desde el primer lugar de la lista hasta el último.
        ASCENDING.forEach((key, index) => {
          quoteItemIds[Math.floor((index * (size - 1)) / (ASCENDING.length - 1))] = itemIds[key];
        });
        const filter = {
          statuses: ALL_STATUSES,
          quoteItemIds,
          ...(countsAsDelayed === undefined ? {} : { delay: { countsAsDelayed, openStatuses: OPEN_STATUSES } }),
        };

        const results: Awaited<ReturnType<PrismaWorkOrderRepository['search']>>[] = [];
        for (let page = 1; page <= pages.length; page += 1) {
          results.push(await repository.search(filter, order, { page, limit }));
        }

        expect(results.map((result) => result.total)).toEqual(pages.map(() => total));
        expect(results.map((result) => orderIds(result.orders))).toEqual(pages.map(idsOf));
      },
    );
  });

  describe('countByStatus y findById', () => {
    it('cuenta todas las órdenes por estado e ignora los estados desconocidos o de otro alcance', async () => {
      const counts = await repository.countByStatus();

      const added = Object.fromEntries(
        ALL_STATUSES.map((status) => [status, (counts.get(status) ?? 0) - (baseline.get(status) ?? 0)]),
      );
      expect(added).toEqual({
        PENDING_MATERIAL_PURCHASE: 1,
        MATERIAL_ORDERED: 1,
        PENDING_CONSTRUCTION: 1,
        IN_CONSTRUCTION: 4,
        FINISHED: 1,
        DELIVERED: 1,
        INVOICED: 1,
        CANCELLED: 1,
      });
      expect([...counts.keys()].filter((status) => !ALL_STATUSES.includes(status))).toEqual([]);
    });

    it.each<[OrderKey, WorkOrderStatusName, Date | null]>([
      ['construction', 'IN_CONSTRUCTION', DELAYED_AT],
      ['purchase', 'PENDING_MATERIAL_PURCHASE', null],
    ])('mapea todos los campos de la orden %s', async (key, status, delayedAt) => {
      const order = await repository.findById(ORDERS[key].id);

      expect(order).not.toBeNull();
      expect({
        id: order!.getId(),
        quoteItemId: order!.getQuoteItemId(),
        status: order!.getStatus().code,
        agreedDeliveryDate: order!.getAgreedDeliveryDate(),
        delayedAt: order!.getDelayedAt(),
        createdAt: order!.getCreatedAt(),
      }).toEqual({
        id: ORDERS[key].id,
        quoteItemId: itemIds[key],
        status,
        agreedDeliveryDate: DELIVERY_DATE,
        delayedAt,
        createdAt: ORDERS[key].createdAt,
      });
    });

    it.each([BASE_ID + 999, 2147483647, -2147483648, 2147483648, -2147483649])(
      'devuelve null para el id inexistente %i',
      async (id) => {
        await expect(repository.findById(id)).resolves.toBeNull();
      },
    );

    it.each(Object.keys(ANOMALOUS) as (keyof typeof ANOMALOUS)[])(
      'falla si el estado de la orden es desconocido o de otro alcance (%s)',
      async (key) => {
        await expect(repository.findById(ANOMALOUS[key].id)).rejects.toThrow();
      },
    );
  });

  describe('history y fecha de corte', () => {
    it('devuelve los cambios de la orden por fecha y, a igual fecha, por id', async () => {
      const history = await repository.history(ORDERS.construction.id);

      expect(
        history.map((change) => ({
          at: change.getAt(),
          from: change.getFrom(),
          to: change.getTo(),
          userId: change.getUserId(),
          reason: change.getReason(),
        })),
      ).toEqual([
        { at: day(4), from: null, to: 'PENDING_MATERIAL_PURCHASE', userId: null, reason: null },
        { at: day(15), from: 'PENDING_MATERIAL_PURCHASE', to: 'MATERIAL_ORDERED', userId, reason: null },
        { at: day(15), from: 'MATERIAL_ORDERED', to: 'PENDING_CONSTRUCTION', userId, reason: 'Llegó el material' },
        { at: day(20), from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION', userId, reason: null },
      ]);
    });

    it('devuelve una lista vacía si la orden no tiene cambios', async () => {
      await expect(repository.history(ORDERS.pending.id)).resolves.toEqual([]);
    });

    it.each<[string, OrderKey]>([
      ['destino desconocido', 'delivered'],
      ['destino de otro alcance', 'invoiced'],
      ['origen desconocido', 'cancelled'],
      ['origen de otro alcance', 'finished'],
    ])('falla si un cambio tiene un estado de %s', async (_case, key) => {
      await expect(repository.history(ORDERS[key].id)).rejects.toThrow();
    });

    it.each(CUT_CASES)('findById y search informan la misma fecha de corte: $scenario', async (cut) => {
      await withCutOrders([cut], async ([{ id, itemId }]) => {
        const found = await repository.findById(id);
        const result = await repository.search({ statuses: ALL_STATUSES, quoteItemIds: [itemId] }, 'asc', {
          page: 1,
          limit: 100,
        });

        expect(found!.getFrozenAt()).toEqual(cut.frozenAt);
        expect(orderIds(result.orders)).toEqual([id]);
        expect(result.orders[0].getFrozenAt()).toEqual(cut.frozenAt);
      });
    });

    it('search asigna a cada orden de la página su propia fecha de corte', async () => {
      const orders: CutOrder[] = [
        {
          status: 'DELIVERED',
          changes: [{ id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'FINISHED', at: FINISHED_AT }],
        },
        {
          status: 'CANCELLED',
          changes: [{ id: CUT_ID + 1, from: 'IN_CONSTRUCTION', to: 'CANCELLED', at: CLOSED_AT }],
        },
        { status: 'FINISHED', changes: [] },
      ];

      await withCutOrders(orders, async (created) => {
        const quoteItemIds = [...created.map(({ itemId }) => itemId), itemIds.construction];

        const result = await repository.search({ statuses: ALL_STATUSES, quoteItemIds }, 'asc', {
          page: 1,
          limit: 100,
        });

        expect(new Map(result.orders.map((order) => [order.getId(), order.getFrozenAt()]))).toEqual(
          new Map([
            [created[0].id, FINISHED_AT],
            [created[1].id, CLOSED_AT],
            [created[2].id, null],
            [ORDERS.construction.id, null],
          ]),
        );
      });
    });
  });
});
