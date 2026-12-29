import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { SignGeneratedFileUrl } from './sign-generated-file-url.use-case';

describe('SignGeneratedFileUrl', () => {
  let world: FilesWorld;

  beforeEach(() => {
    world = new FilesWorld();
  });

  it('firma la URL de lectura por el tiempo pedido', async () => {
    await expect(new SignGeneratedFileUrl(world.storage).execute('generated/abc/original', 3600)).resolves.toBe(
      'https://files.test/generated/abc/original?ttl=3600',
    );
  });

  it('falla sin almacenamiento configurado', async () => {
    world.storage.readsUnavailable = true;

    await expect(new SignGeneratedFileUrl(world.storage).execute('generated/abc/original', 3600)).rejects.toThrow(
      'no está configurado',
    );
  });
});
