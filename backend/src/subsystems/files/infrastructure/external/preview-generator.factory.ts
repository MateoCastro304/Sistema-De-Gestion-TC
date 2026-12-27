import type { LoggerService } from '@nestjs/common';
import { FileStoragePort } from '../../core/domain/ports/file-storage.port';
import { PreviewGeneratorPort } from '../../core/domain/ports/preview-generator.port';
import { ConverterSettings, HttpPreviewGeneratorAdapter } from './http-preview-generator.adapter';
import { UnconfiguredPreviewGeneratorAdapter } from './unconfigured-preview-generator.adapter';

/** Elige el conversor según `FILE_CONVERTER_URL`. Se usa una sola vez, al arrancar. */
export class PreviewGeneratorFactory {
  private static readonly NOT_CONFIGURED_IN_PRODUCTION =
    'El conversor de vistas previas no está configurado: los archivos quedan en PROCESSING. Definí FILE_CONVERTER_URL.';

  static create(
    settings: { url?: string; timeoutMs: number },
    environment: string | undefined,
    storage: FileStoragePort,
    fetchFn: typeof fetch,
    logger: Pick<LoggerService, 'warn'>,
  ): PreviewGeneratorPort {
    if (settings.url) {
      const converter: ConverterSettings = { url: settings.url, timeoutMs: settings.timeoutMs };
      return new HttpPreviewGeneratorAdapter(storage, converter, fetchFn);
    }

    if (environment === 'production') {
      logger.warn(PreviewGeneratorFactory.NOT_CONFIGURED_IN_PRODUCTION);
    }
    return new UnconfiguredPreviewGeneratorAdapter();
  }
}
