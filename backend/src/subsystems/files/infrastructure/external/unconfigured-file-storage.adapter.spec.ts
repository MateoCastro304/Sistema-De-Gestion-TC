import { UnconfiguredFileStorageAdapter } from './unconfigured-file-storage.adapter';

describe('UnconfiguredFileStorageAdapter', () => {
  const storage = new UnconfiguredFileStorageAdapter();

  it('falla al subir, confirmar o borrar, diciendo qué falta', async () => {
    expect(() => storage.bucketName()).toThrow('STORAGE_DRIVER');
    await expect(storage.createUploadUrl()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.statObject()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.keepObject()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.deleteUpload()).rejects.toThrow('STORAGE_DRIVER');
    await expect(storage.deleteKept()).rejects.toThrow('STORAGE_DRIVER');
  });

  it('no da URL de lectura, para que las consultas respondan sin miniatura', async () => {
    await expect(storage.signedReadUrl()).resolves.toBeNull();
  });
});
