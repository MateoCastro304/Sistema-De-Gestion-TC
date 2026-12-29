import { DiscardGeneratedFile } from '../../../files/core/application/use-cases/discard-generated-file.use-case';
import { RegisterGeneratedFile } from '../../../files/core/application/use-cases/register-generated-file.use-case';
import { ReserveGeneratedFile } from '../../../files/core/application/use-cases/reserve-generated-file.use-case';
import { SignGeneratedFileUrl } from '../../../files/core/application/use-cases/sign-generated-file-url.use-case';
import { AdjustableClock } from '../../../files/core/application/use-cases/test-support/files-fakes';
import { FilesWorld } from '../../../files/infrastructure/persistence/in-memory/files-world';
import { FilesReportFilesAdapter } from './files-report-files.adapter';

describe('FilesReportFilesAdapter', () => {
  let world: FilesWorld;
  let adapter: FilesReportFilesAdapter;

  beforeEach(() => {
    world = new FilesWorld();
    adapter = new FilesReportFilesAdapter(
      new ReserveGeneratedFile(world.files, world.storage),
      new RegisterGeneratedFile(world.files, world.storage, new AdjustableClock()),
      new SignGeneratedFileUrl(world.storage),
      new DiscardGeneratedFile(world.storage),
    );
  });

  it('registra el PDF como documento de la cotización', async () => {
    const { storageKey } = await adapter.reserve();

    const id = await adapter.register({
      quotationId: 7,
      storageKey,
      fileName: 'Cotización COT-1-1 - Tornería Castro.pdf',
      sizeBytes: 2048,
      uploadedByUserId: 5,
    });

    expect((await world.files.findById(id))?.toSnapshot()).toMatchObject({
      key: storageKey,
      owner: { entityType: 'QUOTE', entityId: 7 },
      documentType: 'QUOTE_DOCUMENT',
      extension: 'pdf',
      mimeType: 'application/pdf',
      originalName: 'Cotización COT-1-1 - Tornería Castro.pdf',
    });
  });

  it('firma la URL de lectura y descarta el PDF', async () => {
    world.storage.kept.set('generated/abc/original', 2048);

    await expect(adapter.readUrl('generated/abc/original', 3600)).resolves.toBe(
      'https://files.test/generated/abc/original?ttl=3600',
    );
    await adapter.discard('generated/abc/original');

    expect(world.storage.kept.size).toBe(0);
  });
});
