import { FixedClock } from '../../../infrastructure/persistence/in-memory/fixed-clock';
import { InMemoryQuotedItemDirectory } from '../../../infrastructure/persistence/in-memory/in-memory-quoted-item.directory';
import { InMemoryStaffDirectory } from '../../../infrastructure/persistence/in-memory/in-memory-staff.directory';
import { InMemoryWorkOrderRepository } from '../../../infrastructure/persistence/in-memory/in-memory-work-order.repository';
import { WorkOrderNotFound } from '../../domain/errors/work-order-not-found.error';
import { GetWorkOrderDetail } from './get-work-order-detail.use-case';

describe('GetWorkOrderDetail', () => {
  let orders: InMemoryWorkOrderRepository;
  let staff: InMemoryStaffDirectory;
  let useCase: GetWorkOrderDetail;
  const user = { id: 2, firstName: 'Mónica', lastName: 'Ríos' };

  beforeEach(() => {
    orders = new InMemoryWorkOrderRepository();
    const quotedItems = new InMemoryQuotedItemDirectory();
    quotedItems.add(42);
    staff = new InMemoryStaffDirectory();
    staff.users.set(user.id, user);
    orders.add({ id: 53, quoteItemId: 42 });
    useCase = new GetWorkOrderDetail(orders, quotedItems, staff, new FixedClock());
  });

  it('une la orden con los datos de su ítem cotizado', async () => {
    const detail = await useCase.execute(53);

    expect(detail).toMatchObject({
      id: 53,
      status: 'PENDING_CONSTRUCTION',
      delayed: false,
      delayDays: 0,
      description: 'Eje de transmisión',
      itemType: 'SINGLE_PART',
      componentCount: 0,
      deliveryDays: 10,
      plannedSteps: [],
      documents: [],
      cancellationReason: null,
    });
    expect(detail).not.toHaveProperty('itemId');
  });

  it('informa el historial del cambio más antiguo al más reciente, con su actor', async () => {
    const at = new Date('2026-12-16T09:00:00.000Z');
    orders.addChange(53, { at, from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION', userId: null });
    orders.addChange(53);

    const { history } = await useCase.execute(53);

    expect(history).toEqual([
      {
        at: new Date('2026-12-14T13:20:00.000Z'),
        from: null,
        to: 'PENDING_CONSTRUCTION',
        actor: 'USER',
        user,
        reason: null,
      },
      { at, from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION', actor: 'SYSTEM', user: null, reason: null },
    ]);
  });

  it('pide una sola vez a cada usuario del historial', async () => {
    orders.addChange(53);
    orders.addChange(53, { from: 'PENDING_CONSTRUCTION', to: 'IN_CONSTRUCTION' });
    const find = jest.spyOn(staff, 'user');

    await useCase.execute(53);

    expect(find).toHaveBeenCalledTimes(1);
  });

  it('toma el motivo de la cancelación del historial', async () => {
    orders.addChange(53, { from: 'PENDING_CONSTRUCTION', to: 'CANCELLED', reason: 'La pidió el cliente' });

    await expect(useCase.execute(53)).resolves.toMatchObject({ cancellationReason: 'La pidió el cliente' });
  });

  it('rechaza una orden que no existe', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(WorkOrderNotFound);
  });
});
