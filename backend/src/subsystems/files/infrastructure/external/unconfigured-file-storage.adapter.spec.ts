import { UnconfiguredFileStorageAdapter } from './unconfigured-file-storage.adapter';

describe('UnconfiguredFileStorageAdapter', () => {
  const storage = new UnconfiguredFileStorageAdapter();

  it('falla al usar cualquier operación, diciendo qué falta', async () => {
    expect(() => storage.bucketName()).toThrow('STORAGE_DRIVER');
    await expect(storage.createUploadUrl()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.statObject()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.keepObject()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.deleteUpload()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.deleteKept()).rejects.toThrow('STORAGE_DRIVER');
  });
});
