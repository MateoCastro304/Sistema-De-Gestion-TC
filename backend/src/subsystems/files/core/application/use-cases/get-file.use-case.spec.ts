import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { GetFile } from './get-file.use-case';
import { VisibleFileFinder } from './visible-file-finder';

const READER = FileViewer.fromPermissions(['file:read']);
const OUTSIDER = FileViewer.fromPermissions([]);

const build = (world: FilesWorld) => new GetFile(new VisibleFileFinder(world.files), world.storage);

describe('GetFile', () => {
  it('devuelve el recurso archivo con una URL nueva de la miniatura de 1 hora', async () => {
    const world = new FilesWorld();
    const file = world.file({ partId: 7, printableKey: 'derivatives/x/printable.pdf' });

    const view = await build(world).execute({ fileId: file.getId(), viewer: READER });

    expect(view).toEqual({
      id: file.getId(),
      type: 'DRAWING',
      category: 'TWO_D',
      fileName: file.getOriginalName(),
      extension: 'pdf',
      sizeBytes: 972_800,
      status: 'READY',
      thumbnailUrl: `https://files.test/files/${file.getId()}/thumbnail.png?ttl=3600`,
      hasPrintable: true,
      partId: 7,
      entityId: 10,
    });
  });

  it('sin miniatura mientras la vista previa se procesa', async () => {
    const world = new FilesWorld();
    const file = world.file({ previewStatus: 'PROCESSING', thumbnailKey: null });

    const view = await build(world).execute({ fileId: file.getId(), viewer: READER });

    expect(view).toMatchObject({ status: 'PROCESSING', thumbnailUrl: null });
  });

  it.each([
    ['no existe', (world: FilesWorld) => ({ id: '00000000-0000-4000-8000-00000000ffff', viewer: READER, world })],
    [
      'no confirmó la subida',
      (world: FilesWorld) => ({ id: world.file({ confirmed: false }).getId(), viewer: READER, world }),
    ],
    ['el visor no puede leer archivos', (world: FilesWorld) => ({ id: world.file().getId(), viewer: OUTSIDER, world })],
  ])('responde FILE_NOT_FOUND si el archivo %s', async (_caso, arrange) => {
    const { id, viewer, world } = arrange(new FilesWorld());

    await expect(build(world).execute({ fileId: id, viewer })).rejects.toThrow(FileNotFound);
  });
});
