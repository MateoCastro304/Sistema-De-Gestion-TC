import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { ReserveGeneratedFile } from './reserve-generated-file.use-case';

describe('ReserveGeneratedFile', () => {
  it('da una clave propia en cada pedido, con su URL interna de escritura por 10 minutos', async () => {
    const world = new FilesWorld();
    const useCase = new ReserveGeneratedFile(world.files, world.storage);

    const first = await useCase.execute();
    const second = await useCase.execute();

    expect(first.storageKey).toMatch(/^generated\/.+\/original$/);
    expect(first.uploadUrl).toBe(`http://storage.internal/${first.storageKey}?ttl=600&op=write`);
    expect(second.storageKey).not.toBe(first.storageKey);
  });
});
