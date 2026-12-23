import { Logger } from '@nestjs/common';
import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { ConfirmFileUpload } from './confirm-file-upload.use-case';
import { PurgeUnconfirmedFiles } from './purge-unconfirmed-files.use-case';
import { RegisterFileUpload, RegisterFileUploadInput } from './register-file-upload.use-case';
import { AdjustableClock, noPreviews } from './test-support/files-fakes';

const OWNER = { entityType: 'QUOTE_REQUEST' as const, entityId: 1 };
const HOUR = 3600;

describe('PurgeUnconfirmedFiles', () => {
  let files: InMemoryFileRepository;
  let storage: InMemoryFileStorage;
  let clock: AdjustableClock;
  let register: RegisterFileUpload;
  let confirm: ConfirmFileUpload;
  let purge: PurgeUnconfirmedFiles;

  const aPdf: RegisterFileUploadInput = {
    owner: OWNER,
    documentType: 'REQUEST_PDF',
    fileName: 'pedido.pdf',
    extension: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: 100,
    uploadedByUserId: 2,
    exclusive: true,
  };
  const aDrawing: RegisterFileUploadInput = { ...aPdf, documentType: 'DRAWING', exclusive: false };

  const key = (fileId: string) => `files/${fileId}/original`;

  /** Registra y, si se pide, deja el contenido en el almacenamiento. */
  const given = async (input = aDrawing, uploaded = true): Promise<string> => {
    const result = await register.execute(input);
    if (result.outcome !== 'REGISTERED') throw new Error('se esperaba un registro');
    if (uploaded) storage.objects.set(key(result.file.id), input.sizeBytes);
    return result.file.id;
  };

  beforeEach(() => {
    files = new InMemoryFileRepository();
    storage = new InMemoryFileStorage();
    clock = new AdjustableClock();
    register = new RegisterFileUpload(files, storage, clock);
    confirm = new ConfirmFileUpload(files, storage, clock, noPreviews());
    purge = new PurgeUnconfirmedFiles(files, storage, clock);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('elimina registro y contenido de lo que lleva más de 24 horas sin confirmar', async () => {
    const fileId = await given();
    clock.advanceSeconds(25 * HOUR);

    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 0 });
    expect(await files.findById(fileId)).toBeNull();
    expect(storage.objects.size).toBe(0);
    await expect(confirm.execute({ owner: OWNER, fileId })).rejects.toThrow(FileNotFound);
  });

  it('elimina a las 24 horas exactas y no un segundo antes', async () => {
    const fileId = await given();
    clock.advanceSeconds(24 * HOUR - 1);

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 0 });
    expect(await files.findById(fileId)).not.toBeNull();
    expect(storage.objects.size).toBe(1);

    clock.advanceSeconds(1);
    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 0 });
  });

  it('elimina el registro aunque el contenido nunca haya llegado', async () => {
    const fileId = await given(aDrawing, false);
    clock.advanceSeconds(25 * HOUR);

    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 0 });
    expect(await files.findById(fileId)).toBeNull();
  });

  it('no toca un archivo confirmado, por antiguo que sea, y su grupo sigue ocupado', async () => {
    const fileId = await given(aPdf);
    await confirm.execute({ owner: OWNER, fileId });
    clock.advanceSeconds(1000 * HOUR);

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 0 });
    expect((await files.findById(fileId))?.isConfirmed()).toBe(true);
    expect(storage.kept.has((await files.findById(fileId))!.getKey())).toBe(true);
    await expect(register.execute(aPdf)).resolves.toEqual({ outcome: 'SLOT_OCCUPIED' });
  });

  it('no borra nada si el archivo se confirma después de haberlo elegido', async () => {
    const fileId = await given();
    clock.advanceSeconds(25 * HOUR);
    const find = files.findUnconfirmedCreatedUpTo.bind(files);
    jest.spyOn(files, 'findUnconfirmedCreatedUpTo').mockImplementation(async (cutoff) => {
      const chosen = await find(cutoff);
      await confirm.execute({ owner: OWNER, fileId });
      return chosen;
    });

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 0 });
    expect((await files.findById(fileId))?.isConfirmed()).toBe(true);
    expect(storage.kept.has((await files.findById(fileId))!.getKey())).toBe(true);
  });

  it('mientras borra el contenido, el archivo ya no se puede confirmar', async () => {
    const fileId = await given();
    clock.advanceSeconds(25 * HOUR);
    const remove = storage.deleteUpload.bind(storage);
    jest.spyOn(storage, 'deleteUpload').mockImplementation(async (objectKey) => {
      await expect(confirm.execute({ owner: OWNER, fileId })).rejects.toThrow(FileNotFound);
      await remove(objectKey);
    });

    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 0 });
  });

  it('si falla el borrado, conserva el registro como estaba y lo reintenta', async () => {
    const fileId = await given();
    clock.advanceSeconds(25 * HOUR);
    storage.failing.add('deleteUpload');

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 1 });
    expect((await files.findById(fileId))?.isConfirmed()).toBe(false);

    storage.failing.clear();
    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 0 });
    expect(await files.findById(fileId)).toBeNull();
  });

  it('un archivo que falla no impide eliminar los demás', async () => {
    const broken = await given();
    const healthy = await given();
    clock.advanceSeconds(25 * HOUR);
    const remove = storage.deleteUpload.bind(storage);
    jest.spyOn(storage, 'deleteUpload').mockImplementation((objectKey) => {
      return objectKey === key(broken) ? Promise.reject(new Error('sin respuesta')) : remove(objectKey);
    });

    await expect(purge.execute()).resolves.toEqual({ purged: 1, failed: 1 });
    expect(await files.findById(broken)).not.toBeNull();
    expect(await files.findById(healthy)).toBeNull();
  });

  it('una segunda corrida no encuentra nada que hacer', async () => {
    await given();
    clock.advanceSeconds(25 * HOUR);
    await purge.execute();

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 0 });
  });

  it('libera el lugar del PDF de la solicitud', async () => {
    await given(aPdf, false);
    clock.advanceSeconds(25 * HOUR);

    await purge.execute();

    await expect(register.execute(aPdf)).resolves.toMatchObject({ outcome: 'REGISTERED' });
  });
});
