import { Logger } from '@nestjs/common';
import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { ConfirmFileUpload } from './confirm-file-upload.use-case';
import { PurgeUnusedFiles, PurgeUnusedFilesInput } from './purge-unused-files.use-case';
import { RegisterFileUpload, RegisterFileUploadInput } from './register-file-upload.use-case';
import { AdjustableClock, noPreviews } from './test-support/files-fakes';

const HOUR = 3600;

describe('PurgeUnusedFiles', () => {
  let files: InMemoryFileRepository;
  let storage: InMemoryFileStorage;
  let clock: AdjustableClock;
  let register: RegisterFileUpload;
  let confirm: ConfirmFileUpload;
  let purge: PurgeUnusedFiles;
  /** Los que el dueño informa como usados. */
  let used: Set<string>;

  const aDocument: RegisterFileUploadInput = {
    owner: { entityType: 'QUOTE', entityId: 1 },
    documentType: 'PURCHASE_ORDER',
    fileName: 'orden.pdf',
    extension: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 100,
    uploadedByUserId: 2,
    exclusive: false,
  };

  const confirmed = async (): Promise<string> => {
    const result = await register.execute(aDocument);
    if (result.outcome !== 'REGISTERED') throw new Error('se esperaba un registro');
    const { id } = result.file;
    storage.objects.set(`files/${id}/original`, aDocument.sizeBytes);
    await confirm.execute({ owner: aDocument.owner, fileId: id });
    return id;
  };

  const findInUse: PurgeUnusedFilesInput['findInUse'] = (ids) => Promise.resolve(ids.filter((id) => used.has(id)));

  /** Lo confirmado hace 24 horas o más. */
  const run = (overrides: Partial<PurgeUnusedFilesInput> = {}) =>
    purge.execute({
      documentType: 'PURCHASE_ORDER',
      confirmedUpTo: new Date(clock.now().getTime() - 24 * HOUR * 1000),
      findInUse,
      ...overrides,
    });

  const keptOf = (id: string): string[] => [...storage.kept.keys()].filter((key) => key.includes(id));

  beforeEach(() => {
    files = new InMemoryFileRepository();
    storage = new InMemoryFileStorage();
    clock = new AdjustableClock();
    used = new Set();
    register = new RegisterFileUpload(files, storage, clock);
    confirm = new ConfirmFileUpload(files, storage, clock, noPreviews());
    purge = new PurgeUnusedFiles(files, storage);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('elimina original, derivados, lo subido y el registro de uno sin usar confirmado hace 24 horas', async () => {
    const id = await confirmed();
    storage.kept.set(`derivatives/${id}/thumbnail.png`, 1);
    storage.kept.set(`derivatives/${id}/preview.pdf`, 1);
    clock.advanceSeconds(24 * HOUR);

    await expect(run()).resolves.toEqual({ purged: 1, failed: 0 });

    expect(await files.findById(id)).toBeNull();
    expect(keptOf(id)).toEqual([]);
    expect(storage.objects.has(`files/${id}/original`)).toBe(false);
  });

  it('no toca el usado ni el que todavía no cumplió las 24 horas', async () => {
    const inUse = await confirmed();
    used.add(inUse);
    clock.advanceSeconds(24 * HOUR);
    const recent = await confirmed();
    clock.advanceSeconds(23 * HOUR);

    await expect(run()).resolves.toEqual({ purged: 0, failed: 0 });

    expect(await files.findById(inUse)).not.toBeNull();
    expect(await files.findById(recent)).not.toBeNull();
    expect([keptOf(inUse), keptOf(recent)].map((keys) => keys.length)).toEqual([1, 1]);
  });

  it('conserva el que alguien descargó', async () => {
    const id = await confirmed();
    files.downloaded.add(id);
    clock.advanceSeconds(25 * HOUR);

    await expect(run()).resolves.toEqual({ purged: 0, failed: 0 });

    expect(await files.findById(id)).not.toBeNull();
    expect(keptOf(id)).toHaveLength(1);
  });

  it('libera sin borrar el que empieza a usarse después de la primera consulta', async () => {
    const id = await confirmed();
    clock.advanceSeconds(25 * HOUR);
    let asked = 0;

    const result = await run({ findInUse: (ids) => Promise.resolve((asked += 1) === 1 ? [] : ids) });

    expect(result).toEqual({ purged: 0, failed: 0 });
    expect(await files.findById(id)).not.toBeNull();
    expect(keptOf(id)).toHaveLength(1);
  });

  it('si uno falla sigue con los demás, lo deja reservado y lo termina en la corrida siguiente', async () => {
    const failing = await confirmed();
    const other = await confirmed();
    clock.advanceSeconds(25 * HOUR);
    const deleteKept = storage.deleteKept.bind(storage);
    jest
      .spyOn(storage, 'deleteKept')
      .mockImplementation((key) =>
        key.includes(failing) ? Promise.reject(new Error('almacenamiento caído')) : deleteKept(key),
      );

    await expect(run()).resolves.toEqual({ purged: 1, failed: 1 });

    expect(await files.findById(failing)).toBeNull();
    await expect(files.lockForUse(failing)).resolves.toBe(false);
    expect(await files.findById(other)).toBeNull();
    jest.restoreAllMocks();
    await expect(run()).resolves.toEqual({ purged: 1, failed: 0 });
    expect(keptOf(failing)).toEqual([]);
  });

  it('libera el usado que una corrida interrumpida dejó reservado', async () => {
    const id = await confirmed();
    used.add(id);
    await files.claimConfirmedForPurge(id);
    clock.advanceSeconds(25 * HOUR);

    await run();

    expect(await files.findById(id)).not.toBeNull();
  });
});
