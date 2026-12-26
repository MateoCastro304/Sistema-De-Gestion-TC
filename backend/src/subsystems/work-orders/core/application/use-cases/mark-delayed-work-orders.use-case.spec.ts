import { Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../shared/clock/system-clock';
import { InMemoryTransactionManager } from '../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { FixedClock } from '../../../infrastructure/persistence/in-memory/fixed-clock';
import { InMemoryWorkOrderRepository } from '../../../infrastructure/persistence/in-memory/in-memory-work-order.repository';
import { MarkDelayedWorkOrders } from './mark-delayed-work-orders.use-case';

/** El reloj real, detenido en un instante: el día sale de la zona del negocio. */
class StoppedClock extends SystemClock {
  constructor(private readonly instant: string) {
    super();
  }

  override now(): Date {
    return new Date(this.instant);
  }
}

describe('MarkDelayedWorkOrders', () => {
  function setup(clock: ClockPort = new FixedClock()) {
    const orders = new InMemoryWorkOrderRepository();
    return { orders, useCase: new MarkDelayedWorkOrders(orders, new InMemoryTransactionManager(), clock) };
  }

  const delayedAtOf = async (orders: InMemoryWorkOrderRepository, id: number) =>
    (await orders.findById(id))?.getDelayedAt() ?? null;

  afterEach(() => jest.restoreAllMocks());

  describe('execute', () => {
    it('marca las tres vencidas y no la vigente', async () => {
      const { orders, useCase } = setup();
      for (const id of [1, 2, 3]) orders.seed({ id, agreedDeliveryDate: '2026-11-19' });
      orders.seed({ id: 4, agreedDeliveryDate: '2026-11-25' });

      await expect(useCase.execute()).resolves.toEqual({ marked: 3, failed: 0 });

      const marked = new Date('2026-11-20T12:00:00.000Z');
      await expect(Promise.all([1, 2, 3, 4].map((id) => delayedAtOf(orders, id)))).resolves.toEqual([
        marked,
        marked,
        marked,
        null,
      ]);
    });

    it('usa el día de Córdoba: a las 22:00 del 21/12 no marca la que vence ese día', async () => {
      // Ya es 22/12 en UTC.
      const { orders, useCase } = setup(new StoppedClock('2026-12-22T01:00:00.000Z'));
      orders.seed({ id: 1, agreedDeliveryDate: '2026-12-21' });
      orders.seed({ id: 2, agreedDeliveryDate: '2026-12-20' });

      await expect(useCase.execute()).resolves.toEqual({ marked: 1, failed: 0 });

      await expect(delayedAtOf(orders, 1)).resolves.toBeNull();
    });

    it('no cuenta la que dejó de estar pendiente entre la búsqueda y la escritura', async () => {
      const { orders, useCase } = setup();
      orders.seed({ id: 1, agreedDeliveryDate: '2026-11-19' });
      jest.spyOn(orders, 'saveDelayMark').mockResolvedValueOnce(false);

      await expect(useCase.execute()).resolves.toEqual({ marked: 0, failed: 0 });
    });

    it('si una falla, la registra en el log y sigue con las demás', async () => {
      const { orders, useCase } = setup();
      orders.seed({ id: 1, agreedDeliveryDate: '2026-11-19' });
      orders.seed({ id: 2, agreedDeliveryDate: '2026-11-19' });
      jest.spyOn(orders, 'saveDelayMark').mockRejectedValueOnce(new Error('sin base'));
      const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

      await expect(useCase.execute()).resolves.toEqual({ marked: 1, failed: 1 });

      expect(error).toHaveBeenCalledWith(expect.stringContaining('orden de trabajo 1'));
    });
  });
});
