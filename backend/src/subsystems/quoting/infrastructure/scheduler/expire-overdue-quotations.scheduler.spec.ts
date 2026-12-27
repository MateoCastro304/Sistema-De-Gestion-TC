import { Logger } from '@nestjs/common';
import type { ExpireOverdueQuotations } from '../../core/application/use-cases/quote/expire-overdue-quotations.use-case';
import { ExpireOverdueQuotationsScheduler } from './expire-overdue-quotations.scheduler';

describe('ExpireOverdueQuotationsScheduler', () => {
  const execute = jest.fn();
  const scheduler = new ExpireOverdueQuotationsScheduler({ execute } as unknown as ExpireOverdueQuotations);
  let log: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    execute.mockReset();
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('corre el vencimiento e informa lo que hizo', async () => {
    execute.mockResolvedValue({ expired: 3, failed: 1 });

    await scheduler.run();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('Vencimiento de ofertas: 3 vencidas, 1 con error');
  });

  it('no escribe en el log si no había nada que vencer', async () => {
    execute.mockResolvedValue({ expired: 0, failed: 0 });

    await scheduler.run();

    expect(log).not.toHaveBeenCalled();
  });

  it('registra la falla de la corrida sin propagarla', async () => {
    execute.mockRejectedValue(new Error('sin base'));

    await expect(scheduler.run()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('sin base'));
  });
});
