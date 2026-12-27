import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { RegisterGeneratedFile } from './register-generated-file.use-case';
import { AdjustableClock } from './test-support/files-fakes';

describe('RegisterGeneratedFile', () => {
  it('lo registra confirmado, en el lugar definitivo y en la cola de vistas previas', async () => {
    const world = new FilesWorld();
    const clock = new AdjustableClock();
    const useCase = new RegisterGeneratedFile(world.files, world.storage, clock);

    const id = await useCase.execute({
      storageKey: 'generated/abc/original',
      owner: { entityType: 'QUOTE', entityId: 7 },
      documentType: 'QUOTE_DOCUMENT',
      fileName: 'Cotización COT-1-1 - Tornería Castro.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      uploadedByUserId: 5,
    });

    const stored = await world.files.findById(id);
    expect(stored?.toSnapshot()).toMatchObject({
      bucket: 'test-files',
      key: 'generated/abc/original',
      owner: { entityType: 'QUOTE', entityId: 7 },
      documentType: 'QUOTE_DOCUMENT',
      uploadConfirmedAt: clock.now(),
      previewStatus: 'PROCESSING',
      sizeBytes: 2048,
    });
  });
});
