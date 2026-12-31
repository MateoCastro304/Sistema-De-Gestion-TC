import { ClockPort } from '../../../../shared/clock/clock.port';
import { FileStoragePort } from '../../core/domain/ports/file-storage.port';
import { S3ClientFactory, StorageSettings } from './s3-client.factory';
import { S3FileStorageAdapter } from './s3-file-storage.adapter';
import { UnconfiguredFileStorageAdapter } from './unconfigured-file-storage.adapter';

/**
 * Elige el almacenamiento según `STORAGE_DRIVER`. Se usa una sola vez, al arrancar.
 * Sin driver solo se llega en dev y test: en producción la validación del entorno exige `s3`.
 */
export class FileStorageFactory {
  static create(settings: StorageSettings, clock: ClockPort): FileStoragePort {
    if (settings.driver === 's3') {
      return new S3FileStorageAdapter(
        S3ClientFactory.forBackend(settings),
        S3ClientFactory.forSigning(settings),
        // Con el driver s3, la validación del entorno exige los dos buckets.
        { uploads: settings.s3BucketUploads!, files: settings.s3Bucket! },
        clock,
      );
    }

    return new UnconfiguredFileStorageAdapter();
  }
}
