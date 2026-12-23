import { WorkOrder } from '../../domain/entities/work-order.entity';
import { InMemoryWorkOrderRepository } from '../../../infrastructure/persistence/in-memory/in-memory-work-order.repository';
import { GetWorkOrdersByQuoteItems } from './get-work-orders-by-quote-items.use-case';

describe('GetWorkOrdersByQuoteItems', () => {
  const at = new Date('2026-12-14T15:00:00.000Z');
  let orders: InMemoryWorkOrderRepository;
  let useCase: GetWorkOrdersByQuoteItems;

  const create = (quoteItemId: number, hasMaterial = true) =>
    orders.add(WorkOrder.create({ quoteItemId, agreedDeliveryDate: '2026-12-28', hasMaterial, userId: 7, at }));

  beforeEach(() => {
    orders = new InMemoryWorkOrderRepository();
    useCase = new GetWorkOrdersByQuoteItems(orders);
  });

  it('devuelve de cada ítem su orden, con código, estado y entrega pactada', async () => {
    await create(41);
    await create(42, false);

    await expect(useCase.execute([41, 42])).resolves.toEqual([
      {
        quoteItemId: 41,
        id: 51,
        code: 'OT-0051',
        status: 'PENDING_MATERIAL_PURCHASE',
        delayed: false,
        agreedDeliveryDate: '2026-12-28',
      },
      {
        quoteItemId: 42,
        id: 52,
        code: 'OT-0052',
        status: 'PENDING_CONSTRUCTION',
        delayed: false,
        agreedDeliveryDate: '2026-12-28',
      },
    ]);
  });

  it('omite los ítems sin orden y los que no se pidieron', async () => {
    await create(41);
    await create(43);

    await expect(useCase.execute([41, 42])).resolves.toHaveLength(1);
  });

  it('sin ítems no consulta nada', async () => {
    await expect(useCase.execute([])).resolves.toEqual([]);
  });
});
