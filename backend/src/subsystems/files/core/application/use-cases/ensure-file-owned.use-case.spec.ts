import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { StoredFile } from '../../domain/entities/stored-file.entity';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { EnsureFileOwned } from './ensure-file-owned.use-case';

const OWNER = { entityType: 'QUOTE_REQUEST', entityId: 1 } as const;

describe('EnsureFileOwned', () => {
  let files: InMemoryFileRepository;
  let useCase: EnsureFileOwned;

  beforeEach(async () => {
    files = new InMemoryFileRepository();
    await files.add(
      StoredFile.create({
        id: 'a',
        bucket: 'b',
        owner: OWNER,
        documentType: 'DRAWING',
        originalName: 'plano.pdf',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 100,
        uploadedByUserId: 2,
        createdAt: new Date('2026-11-20T12:00:00.000Z'),
      }),
    );
    useCase = new EnsureFileOwned(files);
  });

  it('acepta un archivo de la entidad, aunque no haya confirmado su subida', async () => {
    await expect(useCase.execute({ owner: OWNER, fileId: 'a' })).resolves.toBeUndefined();
  });

  it.each([
    ['inexistente', OWNER, 'otro'],
    ['de otra entidad', { ...OWNER, entityId: 2 }, 'a'],
  ])('rechaza un archivo %s', async (_caso, owner, fileId) => {
    await expect(useCase.execute({ owner, fileId })).rejects.toThrow(FileNotFound);
  });
});
