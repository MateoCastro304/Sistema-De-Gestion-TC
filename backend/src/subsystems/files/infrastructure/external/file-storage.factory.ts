import type { LoggerService } from '@nestjs/common';
import { ClockPort } from '../../../../shared/clock/clock.port';
import { FileStoragePort } from '../../core/domain/ports/file-storage.port';
import { S3ClientFactory, StorageSettings } from './s3-client.factory';
import { S3FileStorageAdapter } from './s3-file-storage.adapter';
import { UnconfiguredFileStorageAdapter } from './unconfigured-file-storage.adapter';

/** Elige el almacenamiento según `STORAGE_DRIVER`. Se usa una sola vez, al arrancar. */
export class FileStorageFactory {
  private static readonly NOT_CONFIGURED_IN_PRODUCTION =
    'El almacenamiento de archivos no está configurado: la aplicación arranca, pero subir documentos va a fallar. ' +
    'Definí STORAGE_DRIVER=s3 y las variables S3_*.';

  static create(
    settings: StorageSettings,
    environment: string | undefined,
    clock: ClockPort,
    logger: Pick<LoggerService, 'warn'>,
  ): FileStoragePort {
    if (settings.driver === 's3') {
      return new S3FileStorageAdapter(
        S3ClientFactory.forBackend(settings),
        S3ClientFactory.forSigning(settings),
        // Con el driver s3, la validación del entorno exige los dos buckets.
        { uploads: settings.s3BucketUploads!, files: settings.s3Bucket! },
        clock,
      );
    }

    if (environment === 'production') {
      logger.warn(FileStorageFactory.NOT_CONFIGURED_IN_PRODUCTION);
    }
    return new UnconfiguredFileStorageAdapter();
  }
}
