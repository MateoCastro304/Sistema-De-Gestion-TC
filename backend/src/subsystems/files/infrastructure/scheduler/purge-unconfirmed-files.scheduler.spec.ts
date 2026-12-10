import { Logger } from '@nestjs/common';
import type { PurgeUnconfirmedFiles } from '../../core/application/use-cases/purge-unconfirmed-files.use-case';
import { PurgeUnconfirmedFilesScheduler } from './purge-unconfirmed-files.scheduler';

describe('PurgeUnconfirmedFilesScheduler', () => {
  const execute = jest.fn();
  const scheduler = new PurgeUnconfirmedFilesScheduler({ execute } as unknown as PurgeUnconfirmedFiles);
  let log: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    execute.mockReset();
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('corre la limpieza e informa lo que hizo', async () => {
    execute.mockResolvedValue({ purged: 2, failed: 1 });

    await scheduler.run();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('Limpieza de subidas sin confirmar: 2 eliminadas, 1 con error');
  });

  it('no escribe en el log si no había nada que limpiar', async () => {
    execute.mockResolvedValue({ purged: 0, failed: 0 });

    await scheduler.run();

    expect(log).not.toHaveBeenCalled();
  });

  it('registra la falla sin propagarla', async () => {
    execute.mockRejectedValue(new Error('sin base'));

    await expect(scheduler.run()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('sin base'));
  });
});
