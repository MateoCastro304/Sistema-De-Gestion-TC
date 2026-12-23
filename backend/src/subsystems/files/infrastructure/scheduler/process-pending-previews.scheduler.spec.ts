import { Logger } from '@nestjs/common';
import type { ProcessPendingPreviews } from '../../core/application/use-cases/process-pending-previews.use-case';
import { ProcessPendingPreviewsScheduler } from './process-pending-previews.scheduler';

describe('ProcessPendingPreviewsScheduler', () => {
  const execute = jest.fn();
  const scheduler = new ProcessPendingPreviewsScheduler({ execute } as unknown as ProcessPendingPreviews);
  let error: jest.SpyInstance;

  beforeEach(() => {
    execute.mockReset();
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('corre el procesamiento de la cola', async () => {
    execute.mockResolvedValue(undefined);

    await scheduler.run();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });

  it('registra la falla sin propagarla, para que la corrida siguiente salga igual', async () => {
    execute.mockRejectedValueOnce(new Error('sin base')).mockResolvedValue(undefined);

    await expect(scheduler.run()).resolves.toBeUndefined();
    await scheduler.run();

    expect(error).toHaveBeenCalledWith(expect.stringContaining('sin base'));
    expect(execute).toHaveBeenCalledTimes(2);
  });
});
