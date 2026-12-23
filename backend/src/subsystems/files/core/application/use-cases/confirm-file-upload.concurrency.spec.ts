import { Logger } from '@nestjs/common';
import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { ConfirmFileUpload } from './confirm-file-upload.use-case';
import { PurgeUnconfirmedFiles } from './purge-unconfirmed-files.use-case';
import { RegisterFileUpload, RegisterFileUploadInput } from './register-file-upload.use-case';
import { AdjustableClock, noPreviews } from './test-support/files-fakes';

const OWNER = { entityType: 'QUOTE_REQUEST' as const, entityId: 1 };
const PDF: RegisterFileUploadInput = {
  owner: OWNER,
  documentType: 'REQUEST_PDF',
  fileName: 'pedido.pdf',
  extension: 'pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
  uploadedByUserId: 2,
  exclusive: true,
};

/**
 * Operaciones que se cruzan sobre un mismo archivo. El cruce se provoca a mano:
 * un paso de la operación en curso ejecuta la otra antes de seguir.
 */
describe('ConfirmFileUpload ante operaciones simultáneas', () => {
  let files: InMemoryFileRepository;
  let storage: InMemoryFileStorage;
  let clock: AdjustableClock;
  let register: RegisterFileUpload;
  let confirm: ConfirmFileUpload;
  let purge: PurgeUnconfirmedFiles;
  let fileId: string;
  let uploadKey: string;

  const upload = (sizeBytes: number, content: string) => {
    storage.objects.set(uploadKey, sizeBytes);
    storage.contents.set(uploadKey, content);
  };

  const run = () => confirm.execute({ owner: OWNER, fileId });

  /** Lo que se puede leer del archivo confirmado, desde la clave que dice su registro. */
  const confirmedCopy = async () => {
    const file = await files.findById(fileId);
    if (!file?.isConfirmed()) return null;
    return { sizeBytes: storage.kept.get(file.getKey()), content: storage.keptContents.get(file.getKey()) };
  };

  /** La primera consulta de lo subido ve lo de ese momento, y antes de devolverlo ocurre `meanwhile`. */
  const afterFirstStat = (meanwhile: () => Promise<unknown>) => {
    const stat = storage.statObject.bind(storage);
    jest.spyOn(storage, 'statObject').mockImplementationOnce(async (key) => {
      const seen = await stat(key);
      await meanwhile();
      return seen;
    });
  };

  /** Antes del primer guardado de una confirmación ocurre `meanwhile`. */
  const beforeFirstSave = (meanwhile: () => Promise<unknown>) => {
    const save = files.saveConfirmation.bind(files);
    jest.spyOn(files, 'saveConfirmation').mockImplementationOnce(async (file) => {
      await meanwhile();
      return save(file);
    });
  };

  beforeEach(async () => {
    files = new InMemoryFileRepository();
    storage = new InMemoryFileStorage();
    clock = new AdjustableClock();
    register = new RegisterFileUpload(files, storage, clock);
    confirm = new ConfirmFileUpload(files, storage, clock, noPreviews());
    purge = new PurgeUnconfirmedFiles(files, storage, clock);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const result = await register.execute(PDF);
    if (result.outcome !== 'REGISTERED') throw new Error('se esperaba un registro');
    fileId = result.file.id;
    uploadKey = (await files.findById(fileId))!.getKey();
  });

  afterEach(() => jest.restoreAllMocks());

  it('un reemplazo no borra el PDF que se confirmó mientras lo decidía', async () => {
    clock.advanceSeconds(30 * 60 + 1);
    afterFirstStat(async () => {
      upload(100, 'original');
      await run();
    });

    await expect(register.execute(PDF)).resolves.toEqual({ outcome: 'SLOT_OCCUPIED' });
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
  });

  it('un descarte por tamaño atrasado no borra lo que otro confirmó', async () => {
    upload(99, 'cortado');
    afterFirstStat(async () => {
      upload(100, 'original');
      await run();
    });

    await expect(run()).resolves.toMatchObject({ id: fileId });
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
  });

  it.each([
    ['otro tamaño', 99],
    ['el mismo tamaño', 100],
  ])('un intento atrasado no pisa la copia confirmada con un contenido de %s', async (_case, sizeBytes) => {
    upload(100, 'original');
    afterFirstStat(async () => {
      await run();
      upload(sizeBytes, 'posterior');
    });

    await expect(run()).resolves.toMatchObject({ id: fileId });
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
    expect(storage.kept.size).toBe(1);
  });

  it('dos confirmaciones a la vez responden lo mismo y dejan una sola copia', async () => {
    upload(100, 'original');

    const [first, second] = await Promise.all([run(), run()]);

    expect(second).toEqual(first);
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
    expect(storage.kept.size).toBe(1);
  });

  it('responde el estado actual si lo subido desaparece después de que otro confirmó', async () => {
    upload(100, 'original');
    afterFirstStat(async () => {
      await run();
      storage.objects.delete(uploadKey);
    });

    await expect(run()).resolves.toMatchObject({ id: fileId });
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
  });

  it('si el registro se borra antes de guardar, responde 404 y no deja la copia', async () => {
    upload(100, 'original');
    beforeFirstSave(() => files.deleteUnconfirmed(fileId));

    await expect(run()).rejects.toThrow(FileNotFound);
    expect(storage.kept.size).toBe(0);
  });

  it('si la limpieza reserva el registro antes de guardar, responde 404 y no queda nada', async () => {
    upload(100, 'original');
    clock.advanceSeconds(25 * 3600);
    beforeFirstSave(() => purge.execute());

    await expect(run()).rejects.toThrow(FileNotFound);
    expect(await files.findById(fileId)).toBeNull();
    expect(storage.objects.size).toBe(0);
    expect(storage.kept.size).toBe(0);
  });

  it('la limpieza no borra la copia si otra corrida liberó el registro y se confirmó', async () => {
    upload(100, 'original');
    clock.advanceSeconds(25 * 3600);
    const claim = files.claimForPurge.bind(files);
    jest.spyOn(files, 'claimForPurge').mockImplementationOnce(async (id) => {
      const claimed = await claim(id);
      await files.releaseFromPurge(id);
      await run();
      return claimed;
    });

    await expect(purge.execute()).resolves.toEqual({ purged: 0, failed: 0 });
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
  });

  it('si el guardado falla después de escribir, conserva la copia', async () => {
    upload(100, 'original');
    const save = files.saveConfirmation.bind(files);
    jest.spyOn(files, 'saveConfirmation').mockImplementationOnce(async (file) => {
      await save(file);
      throw new Error('se cortó la conexión');
    });

    await expect(run()).rejects.toThrow('se cortó la conexión');
    expect(await confirmedCopy()).toEqual({ sizeBytes: 100, content: 'original' });
    await expect(run()).resolves.toMatchObject({ id: fileId });
  });

  it('si el guardado falla sin que se sepa si escribió, no borra la copia', async () => {
    upload(100, 'original');
    jest.spyOn(files, 'saveConfirmation').mockRejectedValueOnce(new Error('sin respuesta'));

    await expect(run()).rejects.toThrow('sin respuesta');
    expect(storage.kept.size).toBe(1);
    expect((await files.findById(fileId))?.isConfirmed()).toBe(false);
  });
});
