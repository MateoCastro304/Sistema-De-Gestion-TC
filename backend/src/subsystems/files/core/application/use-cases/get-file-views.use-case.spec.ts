import { GetFileViews } from './get-file-views.use-case';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';

describe('GetFileViews', () => {
  it('describe el archivo con la miniatura firmada por 1 hora', async () => {
    const world = new FilesWorld();
    const file = world.file({ originalName: 'brida.pdf', partId: 4, printableKey: 'p.pdf' });

    const [view] = await new GetFileViews(world.files, world.storage).execute([file.getId()]);

    expect(view).toEqual({
      id: file.getId(),
      type: 'DRAWING',
      category: 'TWO_D',
      fileName: 'brida.pdf',
      extension: 'pdf',
      sizeBytes: 972_800,
      status: 'READY',
      thumbnailUrl: `https://files.test/files/${file.getId()}/thumbnail.png?ttl=3600`,
      hasPrintable: true,
      partId: 4,
    });
  });

  it('no da miniatura mientras la vista previa no está lista', async () => {
    const world = new FilesWorld();
    const file = world.file({ previewStatus: 'PROCESSING', thumbnailKey: null });

    const [view] = await new GetFileViews(world.files, world.storage).execute([file.getId()]);

    expect(view.status).toBe('PROCESSING');
    expect(view.thumbnailUrl).toBeNull();
  });

  it('sin almacenamiento configurado describe el archivo sin miniatura', async () => {
    const world = new FilesWorld();
    const file = world.file();
    world.storage.readsUnavailable = true;

    const [view] = await new GetFileViews(world.files, world.storage).execute([file.getId()]);

    expect(view.status).toBe('READY');
    expect(view.thumbnailUrl).toBeNull();
  });

  it('no oculta una falla del almacenamiento al firmar la miniatura', async () => {
    const world = new FilesWorld();
    const file = world.file();
    world.storage.failing.add('signedReadUrl');

    await expect(new GetFileViews(world.files, world.storage).execute([file.getId()])).rejects.toThrow(
      'Falló el almacenamiento: signedReadUrl',
    );
  });

  it('respeta el orden pedido y omite los inexistentes', async () => {
    const world = new FilesWorld();
    const first = world.file();
    const second = world.file();

    const views = await new GetFileViews(world.files, world.storage).execute([
      second.getId(),
      '00000000-0000-4000-8000-00000000ffff',
      first.getId(),
    ]);

    expect(views.map((view) => view.id)).toEqual([second.getId(), first.getId()]);
  });
});
