import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { RegisterFileUpload, RegisterFileUploadInput } from './register-file-upload.use-case';
import { AdjustableClock } from './test-support/files-fakes';

const OWNER = { entityType: 'QUOTE_REQUEST' as const, entityId: 1 };

const input = (overrides: Partial<RegisterFileUploadInput> = {}): RegisterFileUploadInput => ({
  owner: OWNER,
  documentType: 'REQUEST_PDF',
  fileName: 'pedido.pdf',
  extension: 'pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
  uploadedByUserId: 2,
  exclusive: true,
  ...overrides,
});

describe('RegisterFileUpload', () => {
  let files: InMemoryFileRepository;
  let storage: InMemoryFileStorage;
  let clock: AdjustableClock;
  let useCase: RegisterFileUpload;

  beforeEach(() => {
    files = new InMemoryFileRepository();
    storage = new InMemoryFileStorage();
    clock = new AdjustableClock();
    useCase = new RegisterFileUpload(files, storage, clock);
  });

  const registered = async (overrides: Partial<RegisterFileUploadInput> = {}) => {
    const result = await useCase.execute(input(overrides));
    if (result.outcome !== 'REGISTERED') throw new Error('se esperaba un registro');
    return result;
  };

  const slot = async () => (await files.findByOwnerAndType(OWNER, 'REQUEST_PDF')).map((file) => file.getId());

  const upload = (fileId: string, sizeBytes: number) => storage.objects.set(`files/${fileId}/original`, sizeBytes);

  it('registra sin confirmar y entrega la URL de subida', async () => {
    const result = await registered();

    expect(result.file).toMatchObject({ status: 'PROCESSING', category: 'TWO_D', fileName: 'pedido.pdf' });
    expect(result.upload.url).toContain(`files/${result.file.id}/original?expires=1800`);
    expect((await files.findById(result.file.id))?.isConfirmed()).toBe(false);
  });

  it('admite varios archivos en un grupo no exclusivo', async () => {
    await registered({ documentType: 'DRAWING', exclusive: false });
    await registered({ documentType: 'DRAWING', exclusive: false });

    expect(await files.findByOwnerAndType(OWNER, 'DRAWING')).toHaveLength(2);
  });

  it('no admite otro mientras la URL del pendiente esté vigente, incluso a los 30 minutos exactos', async () => {
    const { file } = await registered();
    clock.advanceSeconds(30 * 60);

    expect(await useCase.execute(input())).toEqual({ outcome: 'SLOT_OCCUPIED' });
    expect(await slot()).toEqual([file.id]);
  });

  it('no admite otro si hay uno confirmado, aunque sea viejo', async () => {
    const { file } = await registered();
    const stored = (await files.findById(file.id))!;
    stored.confirmUpload(clock.now(), 'test-files', stored.keptKeyFor('intento'));
    await files.saveConfirmation(stored);
    clock.advanceSeconds(48 * 3600);

    expect(await useCase.execute(input())).toEqual({ outcome: 'SLOT_OCCUPIED' });
  });

  describe('con un pendiente de URL vencida', () => {
    let previousId: string;

    beforeEach(async () => {
      previousId = (await registered()).file.id;
      clock.advanceSeconds(30 * 60 + 1);
    });

    it('lo reemplaza si su contenido no llegó', async () => {
      const { file } = await registered();

      expect(await slot()).toEqual([file.id]);
      expect(await files.findById(previousId)).toBeNull();
    });

    it('lo descarta, con su objeto, si llegó con otro tamaño', async () => {
      upload(previousId, 99);

      const { file } = await registered();

      expect(await slot()).toEqual([file.id]);
      expect(storage.objects.size).toBe(0);
    });

    it('lo conserva si llegó con el tamaño esperado', async () => {
      upload(previousId, 100);

      expect(await useCase.execute(input())).toEqual({ outcome: 'SLOT_OCCUPIED' });
      expect(await slot()).toEqual([previousId]);
      expect(storage.objects.size).toBe(1);
    });

    it.each(['statObject', 'deleteUpload', 'createUploadUrl'] as const)(
      'si falla %s, falla sin cambiar los registros',
      async (operation) => {
        upload(previousId, 99);
        storage.failing.add(operation);

        await expect(useCase.execute(input())).rejects.toThrow('Falló el almacenamiento');
        expect(await slot()).toEqual([previousId]);
        expect(storage.objects.size).toBe(1);
      },
    );
  });
});
