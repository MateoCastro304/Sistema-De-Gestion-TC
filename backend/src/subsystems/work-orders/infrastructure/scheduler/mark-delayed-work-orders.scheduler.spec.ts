import { Logger } from '@nestjs/common';
import type { MarkDelayedWorkOrders } from '../../core/application/use-cases/mark-delayed-work-orders.use-case';
import { MarkDelayedWorkOrdersScheduler } from './mark-delayed-work-orders.scheduler';

describe('MarkDelayedWorkOrdersScheduler', () => {
  const execute = jest.fn();
  const scheduler = new MarkDelayedWorkOrdersScheduler({ execute } as unknown as MarkDelayedWorkOrders);
  let log: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    execute.mockReset();
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('corre el control e informa lo que hizo', async () => {
    execute.mockResolvedValue({ marked: 3, failed: 1 });

    await scheduler.run();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('Control de plazos de entrega: 3 marcadas como demoradas, 1 con error');
  });

  it('no escribe en el log si no había nada que marcar', async () => {
    execute.mockResolvedValue({ marked: 0, failed: 0 });

    await scheduler.run();

    expect(log).not.toHaveBeenCalled();
  });

  it('registra la falla de la corrida sin propagarla', async () => {
    execute.mockRejectedValue(new Error('sin base'));

    await expect(scheduler.run()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('sin base'));
  });
});
