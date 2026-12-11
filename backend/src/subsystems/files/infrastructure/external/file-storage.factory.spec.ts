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
  const warn = jest.fn<void, [string]>();
  const create = (driver: string, environment: string | undefined) =>
    FileStorageFactory.create({ ...SETTINGS, driver }, environment, new AdjustableClock(), { warn });

  beforeEach(() => warn.mockClear());

  it.each(['development', 'test', 'production'])('con el driver s3 usa S3 sin advertir (%s)', (environment) => {
    const storage = create('s3', environment);

    expect(storage).toBeInstanceOf(S3FileStorageAdapter);
    expect(storage.bucketName()).toBe('uploads');
    expect(warn).not.toHaveBeenCalled();
  });

  it('en producción sin S3 arranca sin configurar y lo advierte una vez', () => {
    expect(create('local', 'production')).toBeInstanceOf(UnconfiguredFileStorageAdapter);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('STORAGE_DRIVER=s3');
    expect(warn.mock.calls[0][0]).not.toContain('testsecretkey');
  });

  it.each(['development', 'test', undefined])('fuera de producción sin S3 no advierte (%s)', (environment) => {
    expect(create('local', environment)).toBeInstanceOf(UnconfiguredFileStorageAdapter);
    expect(warn).not.toHaveBeenCalled();
  });
});
