import { AdjustableClock } from '../../core/application/use-cases/test-support/files-fakes';
import { FileStorageFactory } from './file-storage.factory';
import type { StorageSettings } from './s3-client.factory';
import { S3FileStorageAdapter } from './s3-file-storage.adapter';
import { UnconfiguredFileStorageAdapter } from './unconfigured-file-storage.adapter';

const SETTINGS: StorageSettings = {
  driver: 's3',
  s3Region: 'us-east-1',
  s3Endpoint: 'http://storage-internal:8333',
  s3PublicEndpoint: 'http://storage-public:8333',
  s3ForcePathStyle: true,
  s3Bucket: 'files',
  s3BucketUploads: 'uploads',
  s3AccessKeyId: 'testaccesskey',
  s3SecretAccessKey: 'testsecretkey',
};

describe('FileStorageFactory', () => {
  const create = (driver: string | undefined) =>
    FileStorageFactory.create({ ...SETTINGS, driver }, new AdjustableClock());

  it('con el driver s3 usa S3', () => {
    const storage = create('s3');

    expect(storage).toBeInstanceOf(S3FileStorageAdapter);
    expect(storage.bucketName()).toBe('uploads');
  });

  it('sin driver (dev y test) arranca sin almacenamiento configurado', () => {
    expect(create(undefined)).toBeInstanceOf(UnconfiguredFileStorageAdapter);
  });
});
