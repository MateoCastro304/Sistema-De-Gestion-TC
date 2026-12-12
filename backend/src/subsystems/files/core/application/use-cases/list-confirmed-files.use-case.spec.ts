import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { StoredFile } from '../../domain/entities/stored-file.entity';
import { ListConfirmedFiles } from './list-confirmed-files.use-case';

const file = (id: string, entityId: number, confirmed: boolean): StoredFile => {
  const stored = StoredFile.create({
    id,
    bucket: 'b',
    owner: { entityType: 'QUOTE_REQUEST', entityId },
    documentType: 'DRAWING',
    originalName: 'plano.pdf',
    extension: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 100,
    uploadedByUserId: 2,
    createdAt: new Date('2026-11-20T12:00:00.000Z'),
  });
  if (confirmed) stored.confirmUpload(new Date('2026-11-20T12:01:00.000Z'), 'files', stored.keptKeyFor('intento'));
  return stored;
};

describe('ListConfirmedFiles', () => {
  it('devuelve solo los confirmados de las entidades pedidas', async () => {
    const files = new InMemoryFileRepository();
    await files.add(file('a', 1, true));
    await files.add(file('b', 1, false));
    await files.add(file('c', 2, true));
    await files.add(file('d', 3, true));

    const found = await new ListConfirmedFiles(files, new InMemoryFileStorage()).execute({
      entityType: 'QUOTE_REQUEST',
      entityIds: [1, 2],
    });

    expect(found.map((view) => [view.id, view.entityId])).toEqual([
      ['a', 1],
      ['c', 2],
    ]);
  });

  it('informa la pieza y firma la miniatura por 1 hora solo con la vista previa lista', async () => {
    const files = new InMemoryFileRepository();
    const ready = file('a', 1, true).toSnapshot();
    await files.add(
      StoredFile.reconstruct({ ...ready, previewStatus: 'READY', thumbnailKey: 'files/a/t.png', partId: 4 }),
    );
    await files.add(StoredFile.reconstruct({ ...file('b', 1, true).toSnapshot(), thumbnailKey: 'files/b/t.png' }));

    const found = await new ListConfirmedFiles(files, new InMemoryFileStorage()).execute({
      entityType: 'QUOTE_REQUEST',
      entityIds: [1],
    });

    expect(found.map((view) => [view.id, view.thumbnailUrl, view.partId])).toEqual([
      ['a', 'https://files.test/files/a/t.png?ttl=3600', 4],
      ['b', null, null],
    ]);
  });
});
