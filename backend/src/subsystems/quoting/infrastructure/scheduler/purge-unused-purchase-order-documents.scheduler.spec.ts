import { Logger } from '@nestjs/common';
import type { PurgeUnusedPurchaseOrderDocuments } from '../../core/application/use-cases/quote/purge-unused-purchase-order-documents.use-case';
import { PurgeUnusedPurchaseOrderDocumentsScheduler } from './purge-unused-purchase-order-documents.scheduler';

describe('PurgeUnusedPurchaseOrderDocumentsScheduler', () => {
  const execute = jest.fn();
  const scheduler = new PurgeUnusedPurchaseOrderDocumentsScheduler({
    execute,
  } as unknown as PurgeUnusedPurchaseOrderDocuments);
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
    expect(log).toHaveBeenCalledWith('Limpieza de documentos de orden de compra sin usar: 2 eliminados, 1 con error');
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
