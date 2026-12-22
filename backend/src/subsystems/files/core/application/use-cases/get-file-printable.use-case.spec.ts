import { AdjustableClock } from './test-support/files-fakes';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { PreviewNotReady } from '../../domain/errors/preview-not-ready.error';
import { PrintableNotAvailable } from '../../domain/errors/printable-not-available.error';
import { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { GetFilePrintable } from './get-file-printable.use-case';
import { VisibleFileFinder } from './visible-file-finder';

const READER = FileViewer.fromPermissions(['file:read']);

const build = (world: FilesWorld) =>
  new GetFilePrintable(new VisibleFileFinder(world.files), world.storage, new AdjustableClock());

describe('GetFilePrintable', () => {
  it('devuelve la URL firmada del PDF imprimible, que vence en 1 hora', async () => {
    const world = new FilesWorld();
    const file = world.file({
      extension: 'step',
      documentType: 'MODEL_3D',
      printableKey: 'derivatives/x/printable.pdf',
    });

    const delivery = await build(world).execute({ fileId: file.getId(), viewer: READER });

    expect(delivery).toEqual({
      fileId: file.getId(),
      url: 'https://files.test/derivatives/x/printable.pdf?ttl=3600',
      expiresAt: new Date('2026-11-20T13:00:00.000Z'),
    });
  });

  it('en PROCESSING todavía no está listo', async () => {
    const world = new FilesWorld();
    const file = world.file({ extension: 'step', previewStatus: 'PROCESSING', thumbnailKey: null });

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER })).rejects.toThrow(PreviewNotReady);
  });

  it.each([
    ['listo sin imprimible', { previewStatus: 'READY' as const }],
    ['sin vista previa', { previewStatus: 'NO_PREVIEW' as const, thumbnailKey: null }],
  ])('un 3D %s responde PRINTABLE_NOT_AVAILABLE', async (_caso, overrides) => {
    const world = new FilesWorld();
    const file = world.file({ extension: 'step', documentType: 'MODEL_3D', ...overrides });

    await expect(build(world).execute({ fileId: file.getId(), viewer: READER })).rejects.toThrow(PrintableNotAvailable);
  });

  it('un archivo que el visor no ve es FILE_NOT_FOUND', async () => {
    const world = new FilesWorld();
    const file = world.file({ printableKey: 'derivatives/x/printable.pdf' });

    await expect(
      build(world).execute({ fileId: file.getId(), viewer: FileViewer.fromPermissions([]) }),
    ).rejects.toThrow(FileNotFound);
  });
});
