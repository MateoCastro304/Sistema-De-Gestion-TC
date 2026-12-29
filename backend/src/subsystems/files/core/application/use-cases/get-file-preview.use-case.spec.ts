import { AdjustableClock } from './test-support/files-fakes';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { PreviewNotAvailable } from '../../domain/errors/preview-not-available.error';
import { PreviewNotReady } from '../../domain/errors/preview-not-ready.error';
import { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { GetFilePreview } from './get-file-preview.use-case';
import { VisibleFileFinder } from './visible-file-finder';

const READER = FileViewer.fromPermissions(['file:read']);

const build = (world: FilesWorld) =>
  new GetFilePreview(new VisibleFileFinder(world.files), world.storage, new AdjustableClock());

describe('GetFilePreview', () => {
  it.each([
    ['dwg', 'DRAWING', 'TWO_D', 'PDF'],
    ['step', 'MODEL_3D', 'THREE_D', 'GLB'],
    ['png', 'PATTERN_PHOTO', 'IMAGE', 'IMAGE'],
  ] as const)('de un .%s devuelve la vista %s en formato %s', async (extension, documentType, category, format) => {
    const world = new FilesWorld();
    const file = world.file({ extension, documentType, previewFormat: format, previewKey: 'derivatives/x/preview' });

    const delivery = await build(world).execute({ fileId: file.getId(), viewer: READER });

    expect(delivery).toEqual({
      fileId: file.getId(),
      category,
      previewFormat: format,
      url: 'https://files.test/derivatives/x/preview?ttl=3600',
      expiresAt: new Date('2026-11-20T13:00:00.000Z'),
    });
  });

  it('cada pedido firma una URL nueva, con su propio vencimiento', async () => {
    const world = new FilesWorld();
    const clock = new AdjustableClock();
    const file = world.file({ previewFormat: 'PDF', previewKey: 'derivatives/x/preview.pdf' });
    const preview = new GetFilePreview(new VisibleFileFinder(world.files), world.storage, clock);

    const first = await preview.execute({ fileId: file.getId(), viewer: READER });
    clock.advanceSeconds(60);
    const second = await preview.execute({ fileId: file.getId(), viewer: READER });

    expect(second.expiresAt.getTime() - first.expiresAt.getTime()).toBe(60_000);
  });

  it('mientras se procesa responde PREVIEW_NOT_READY', async () => {
    const world = new FilesWorld();
    const file = world.file({ previewStatus: 'PROCESSING' });

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER })).rejects.toThrow(PreviewNotReady);
  });

  it.each(['pdf', 'sldprt'])('un .%s sin vista previa responde PREVIEW_NOT_AVAILABLE', async (extension) => {
    const world = new FilesWorld();
    const file = world.file({ extension, previewStatus: 'NO_PREVIEW', thumbnailKey: null });

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER })).rejects.toThrow(PreviewNotAvailable);
  });

  it('sin almacenamiento configurado no hay con qué abrir la vista', async () => {
    const world = new FilesWorld();
    world.storage.readsUnavailable = true;
    const file = world.file({ previewFormat: 'PDF', previewKey: 'derivatives/x/preview.pdf' });

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER })).rejects.toThrow(PreviewNotAvailable);
  });

  it('un archivo que el visor no ve es FILE_NOT_FOUND', async () => {
    const world = new FilesWorld();
    const file = world.file({ previewFormat: 'PDF', previewKey: 'derivatives/x/preview.pdf' });

    await expect(
      build(world).execute({ fileId: file.getId(), viewer: FileViewer.fromPermissions([]) }),
    ).rejects.toThrow(FileNotFound);
  });
});
