import { InMemoryWorkOrderRepository } from '../../../infrastructure/persistence/in-memory/in-memory-work-order.repository';
import { CreateWorkOrder, CreateWorkOrderInput } from './create-work-order.use-case';

describe('CreateWorkOrder', () => {
  const at = new Date('2026-12-14T15:00:00.000Z');
  let orders: InMemoryWorkOrderRepository;
  let useCase: CreateWorkOrder;

  const input = (overrides: Partial<CreateWorkOrderInput> = {}): CreateWorkOrderInput => ({
    quoteItemId: 41,
    agreedDeliveryDate: '2026-12-28',
    hasMaterial: true,
    userId: 7,
    at,
    ...overrides,
  });

  beforeEach(() => {
    orders = new InMemoryWorkOrderRepository();
    useCase = new CreateWorkOrder(orders);
  });

  it('guarda la orden y devuelve su número, su código y su estado inicial', async () => {
    await expect(useCase.execute(input())).resolves.toEqual({
      id: 51,
      code: 'OT-0051',
      status: 'PENDING_MATERIAL_PURCHASE',
    });
    expect(orders.orders.map((order) => [order.getQuoteItemId(), order.getAgreedDeliveryDate()])).toEqual([
      [41, '2026-12-28'],
    ]);
  });

  it('sin material nace pendiente de construcción', async () => {
    await expect(useCase.execute(input({ hasMaterial: false }))).resolves.toMatchObject({
      status: 'PENDING_CONSTRUCTION',
    });
  });

  it('el historial empieza con el estado inicial, a nombre del usuario y en el instante indicado', async () => {
    await useCase.execute(input());

    expect(orders.initialChanges.get(51)).toEqual({ from: null, to: 'PENDING_MATERIAL_PURCHASE', at, userId: 7 });
  });

  it('numera las órdenes de forma correlativa', async () => {
    await useCase.execute(input());

    await expect(useCase.execute(input({ quoteItemId: 42 }))).resolves.toMatchObject({ id: 52, code: 'OT-0052' });
  });
});
