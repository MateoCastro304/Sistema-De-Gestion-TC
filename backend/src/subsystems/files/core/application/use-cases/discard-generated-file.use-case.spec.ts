import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { DiscardGeneratedFile } from './discard-generated-file.use-case';

describe('DiscardGeneratedFile', () => {
  it('borra del lugar definitivo, y no falla si no hay nada', async () => {
    const world = new FilesWorld();
    world.storage.kept.set('generated/abc/original', 2048);
    const useCase = new DiscardGeneratedFile(world.storage);

    await useCase.execute('generated/abc/original');

    expect(world.storage.kept.size).toBe(0);
    await expect(useCase.execute('generated/abc/original')).resolves.toBeUndefined();
  });
});
