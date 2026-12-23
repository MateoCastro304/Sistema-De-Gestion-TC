import { InMemoryFileStorage } from '../persistence/in-memory/in-memory-file-storage';
import { HttpPreviewGeneratorAdapter } from './http-preview-generator.adapter';
import { PreviewGeneratorFactory } from './preview-generator.factory';
import { UnconfiguredPreviewGeneratorAdapter } from './unconfigured-preview-generator.adapter';

describe('PreviewGeneratorFactory', () => {
  const storage = new InMemoryFileStorage();
  const fetchFn = jest.fn() as unknown as typeof fetch;
  const logger = { warn: jest.fn() };

  beforeEach(() => jest.resetAllMocks());

  it('con la URL del conversor usa el adaptador HTTP', () => {
    const generator = PreviewGeneratorFactory.create(
      { url: 'http://file-converter:8090', timeoutMs: 1000 },
      'production',
      storage,
      fetchFn,
      logger,
    );

    expect(generator).toBeInstanceOf(HttpPreviewGeneratorAdapter);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('sin la URL arranca igual con el adaptador sin configurar', () => {
    const generator = PreviewGeneratorFactory.create({ timeoutMs: 1000 }, 'development', storage, fetchFn, logger);

    expect(generator).toBeInstanceOf(UnconfiguredPreviewGeneratorAdapter);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('en producción sin la URL, además, deja una advertencia', () => {
    PreviewGeneratorFactory.create({ timeoutMs: 1000 }, 'production', storage, fetchFn, logger);

    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('FILE_CONVERTER_URL'));
  });
});
