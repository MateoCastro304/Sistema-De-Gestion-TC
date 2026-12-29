import { AdjustableClock } from './test-support/files-fakes';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { DownloadFile } from './download-file.use-case';
import { VisibleFileFinder } from './visible-file-finder';

const READER = FileViewer.fromPermissions(['file:read']);
const USER_ID = 42;

const build = (world: FilesWorld) =>
  new DownloadFile(new VisibleFileFinder(world.files), world.storage, world.downloads, new AdjustableClock());

describe('DownloadFile', () => {
  it.each(['READY', 'PROCESSING', 'NO_PREVIEW'] as const)(
    'entrega el original con su nombre y vence en 5 minutos, con la vista previa en %s',
    async (previewStatus) => {
      const world = new FilesWorld();
      const file = world.file({ previewStatus, originalName: 'Eje transmisión.pdf' });

      const delivery = await build(world).execute({ fileId: file.getId(), viewer: READER, userId: USER_ID });

      expect(delivery).toEqual({
        fileId: file.getId(),
        url: `https://files.test/files/${file.getId()}/original?ttl=300&download=Eje%20transmisi%C3%B3n.pdf`,
        expiresAt: new Date('2026-11-20T12:05:00.000Z'),
        fileName: 'Eje transmisión.pdf',
      });
    },
  );

  it('deja en la auditoría quién descargó, qué archivo y cuándo', async () => {
    const world = new FilesWorld();
    const file = world.file();

    await build(world).execute({ fileId: file.getId(), viewer: READER, userId: USER_ID });

    expect(world.downloads.entries).toEqual([
      { fileId: file.getId(), userId: USER_ID, downloadedAt: new Date('2026-11-20T12:00:00.000Z') },
    ]);
  });

  it('dos descargas del mismo archivo dejan dos registros', async () => {
    const world = new FilesWorld();
    const file = world.file();
    const download = build(world);

    await download.execute({ fileId: file.getId(), viewer: READER, userId: USER_ID });
    await download.execute({ fileId: file.getId(), viewer: READER, userId: USER_ID });

    expect(world.downloads.entries).toHaveLength(2);
  });

  it.each([
    ['no existe', (world: FilesWorld) => ({ id: '00000000-0000-4000-8000-00000000ffff', viewer: READER, world })],
    [
      'no confirmó la subida',
      (world: FilesWorld) => ({ id: world.file({ confirmed: false }).getId(), viewer: READER, world }),
    ],
    [
      'el visor no puede leer archivos',
      (world: FilesWorld) => ({ id: world.file().getId(), viewer: FileViewer.fromPermissions([]), world }),
    ],
  ])('no deja auditoría si el archivo %s', async (_caso, arrange) => {
    const { id, viewer, world } = arrange(new FilesWorld());

    await expect(build(world).execute({ fileId: id, viewer, userId: USER_ID })).rejects.toThrow(FileNotFound);

    expect(world.downloads.entries).toEqual([]);
  });

  it('no deja auditoría si no se puede firmar la URL', async () => {
    const world = new FilesWorld();
    world.storage.failing.add('signedDownloadUrl');
    const file = world.file();

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER, userId: USER_ID })).rejects.toThrow();

    expect(world.downloads.entries).toEqual([]);
  });
});
