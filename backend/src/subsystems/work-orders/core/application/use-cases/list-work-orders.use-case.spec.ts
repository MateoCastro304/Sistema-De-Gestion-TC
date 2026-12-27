import { FixedClock } from '../../../infrastructure/persistence/in-memory/fixed-clock';
import { InMemoryQuotedItemDirectory } from '../../../infrastructure/persistence/in-memory/in-memory-quoted-item.directory';
import { InMemoryWorkOrderRepository } from '../../../infrastructure/persistence/in-memory/in-memory-work-order.repository';
import type { WorkOrderSnapshot } from '../../domain/entities/work-order.entity';
import { ListWorkOrders } from './list-work-orders.use-case';

describe('ListWorkOrders', () => {
  let orders: InMemoryWorkOrderRepository;
  let quotedItems: InMemoryQuotedItemDirectory;
  let useCase: ListWorkOrders;

  beforeEach(() => {
    orders = new InMemoryWorkOrderRepository();
    quotedItems = new InMemoryQuotedItemDirectory();
    useCase = new ListWorkOrders(orders, quotedItems, new FixedClock());
  });

  const add = (overrides: Partial<WorkOrderSnapshot> = {}, description?: string) => {
    const order = orders.seed(overrides);
    quotedItems.add(order.quoteItemId, description ? { description } : {});
    return order;
  };
  const ids = async (input: Parameters<ListWorkOrders['execute']>[0] = {}) =>
    (await useCase.execute(input)).items.map((item) => item.id);

  it('muestra facturadas y canceladas solo si se filtra por ellas', async () => {
    add({ status: 'INVOICED' });
    add({ status: 'CANCELLED' });
    add({ status: 'DELIVERED' });

    await expect(ids()).resolves.toEqual([3]);
    await expect(ids({ status: 'INVOICED' })).resolves.toEqual([1]);
    await expect(ids({ status: 'CANCELLED' })).resolves.toEqual([2]);
  });

  it('devuelve una lista vacía y total 0 si nada coincide', async () => {
    add();

    await expect(useCase.execute({ status: 'FINISHED' })).resolves.toMatchObject({ items: [], total: 0 });
  });

  it('pagina de a 20 desde la primera y cuenta todas las páginas', async () => {
    for (let index = 0; index < 21; index++) add();

    const result = await useCase.execute({});

    expect(result).toMatchObject({ total: 21, page: 1, limit: 20 });
    expect(result.items).toHaveLength(20);
    await expect(ids({ page: 2 })).resolves.toEqual([1]);
  });

  describe('demora', () => {
    const delayedAt = new Date('2026-11-19T03:05:00.000Z');

    beforeEach(() => {
      add({ status: 'IN_CONSTRUCTION', delayedAt, agreedDeliveryDate: '2026-11-18' });
      add({ status: 'MATERIAL_ORDERED', delayedAt, agreedDeliveryDate: '2026-11-18' });
      add({ status: 'FINISHED', delayedAt, frozenAt: delayedAt, agreedDeliveryDate: '2026-11-17' });
      add({ status: 'PENDING_CONSTRUCTION' });
      add({ status: 'INVOICED', delayedAt, frozenAt: delayedAt });
    });

    it('con `delayed=true` deja las marcadas que están en un estado abierto', async () => {
      await expect(ids({ delayed: true })).resolves.toEqual([2, 1]);
    });

    it('con `delayed=false` deja el complemento de la lista visible', async () => {
      await expect(ids({ delayed: false })).resolves.toEqual([4, 3]);
    });

    it('informa la marca y los días de atraso', async () => {
      const result = await useCase.execute({ status: 'IN_CONSTRUCTION' });

      expect(result.items[0]).toMatchObject({ delayed: true, delayedAt, delayDays: 2 });
    });

    it('en una finalizada informa los días hasta el corte, no hasta hoy', async () => {
      const result = await useCase.execute({ status: 'FINISHED' });

      expect(result.items[0]).toMatchObject({ delayed: true, delayDays: 2 });
    });
  });

  it('cuenta los indicadores por estado sobre todas las órdenes, sin los filtros', async () => {
    add({ status: 'PENDING_MATERIAL_PURCHASE' });
    add({ status: 'PENDING_CONSTRUCTION' }, 'Brida');
    add({ status: 'IN_CONSTRUCTION' });
    add({ status: 'IN_CONSTRUCTION' });

    const result = await useCase.execute({ status: 'PENDING_CONSTRUCTION', search: 'brida' });

    expect(result.summary).toMatchObject({ pendingMaterialPurchase: 1, pendingConstruction: 1, inConstruction: 2 });
    expect(result.total).toBe(1);
  });

  describe('demoradas en los cuatro estados abiertos', () => {
    const delayedAt = new Date('2026-11-19T03:05:00.000Z');

    beforeEach(() => {
      add({ status: 'PENDING_MATERIAL_PURCHASE', delayedAt }, 'Brida');
      add({ status: 'MATERIAL_ORDERED', delayedAt });
      add({ status: 'PENDING_CONSTRUCTION', delayedAt });
      add({ status: 'IN_CONSTRUCTION', delayedAt });
      add({ status: 'FINISHED', delayedAt, frozenAt: delayedAt });
      add({ status: 'IN_CONSTRUCTION' });
    });

    it('las lista todas con `delayed=true`', async () => {
      await expect(ids({ delayed: true })).resolves.toEqual([4, 3, 2, 1]);
    });

    it('cuenta las marcadas en los cuatro estados abiertos, no las finalizadas ni las sin marca', async () => {
      const result = await useCase.execute({});

      expect(result.summary.delayed).toBe(4);
    });

    it.each<Parameters<ListWorkOrders['execute']>[0]>([
      { status: 'FINISHED' },
      { delayed: false },
      { delayed: true, limit: 1 },
      { search: 'brida' },
      { search: 'engranaje' },
    ])('no lo alteran los filtros %j', async (input) => {
      const result = await useCase.execute(input);

      expect(result.summary.delayed).toBe(4);
    });
  });

  it('ordena por alta y desempata por número, en el sentido pedido', async () => {
    add({ id: 2, createdAt: new Date('2026-12-14T10:00:00.000Z') });
    add({ id: 1, createdAt: new Date('2026-12-14T10:00:00.000Z') });
    add({ id: 3, createdAt: new Date('2026-12-13T10:00:00.000Z') });

    await expect(ids()).resolves.toEqual([2, 1, 3]);
    await expect(ids({ order: 'asc' })).resolves.toEqual([3, 1, 2]);
  });

  it('filtra por descripción antes de paginar', async () => {
    add({}, 'Brida ciega');
    add({}, 'Eje');
    add({}, 'Brida roscada');

    const result = await useCase.execute({ search: 'brida', limit: 1, page: 2 });

    expect(result.total).toBe(2);
    expect(result.items.map((item) => item.id)).toEqual([1]);
  });

  it('con una búsqueda sin coincidencias devuelve la lista vacía', async () => {
    add();

    await expect(useCase.execute({ search: 'engranaje' })).resolves.toMatchObject({ items: [], total: 0 });
    expect(quotedItems.summaryRequests).toEqual([]);
  });

  it('no consulta las descripciones si la búsqueda está en blanco', async () => {
    add();

    await expect(ids({ search: '   ' })).resolves.toEqual([1]);
    expect(quotedItems.searches).toEqual([]);
  });

  it('pide de una sola vez los datos de los ítems de la página', async () => {
    add();
    add();

    await useCase.execute({});

    expect(quotedItems.summaryRequests).toEqual([[2, 1]]);
  });
});
