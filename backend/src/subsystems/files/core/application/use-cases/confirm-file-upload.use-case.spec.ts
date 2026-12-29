import { Logger } from '@nestjs/common';
import { InMemoryFileStorage } from '../../../infrastructure/persistence/in-memory/in-memory-file-storage';
import { InMemoryFileRepository } from '../../../infrastructure/persistence/in-memory/in-memory-file.repository';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileNotUploaded } from '../../domain/errors/file-not-uploaded.error';
import { FileSizeMismatch } from '../../domain/errors/file-size-mismatch.error';
import { ConfirmFileUpload } from './confirm-file-upload.use-case';
import { RegisterFileUpload } from './register-file-upload.use-case';
import type { ProcessPendingPreviews } from './process-pending-previews.use-case';
import { AdjustableClock, PreviewProcessingSpy } from './test-support/files-fakes';

const OWNER = { entityType: 'QUOTE_REQUEST' as const, entityId: 1 };

describe('ConfirmFileUpload', () => {
  let files: InMemoryFileRepository;
  let storage: InMemoryFileStorage;
  let clock: AdjustableClock;
  let previews: PreviewProcessingSpy;
  let register: RegisterFileUpload;
  let confirm: ConfirmFileUpload;
  let fileId: string;

  const registerPdf = async (): Promise<string> => {
    const result = await register.execute({
      owner: OWNER,
      documentType: 'REQUEST_PDF',
      fileName: 'pedido.pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: 100,
      uploadedByUserId: 2,
      exclusive: true,
    });
    if (result.outcome !== 'REGISTERED') throw new Error('se esperaba un registro');
    return result.file.id;
  };

  const upload = (sizeBytes: number) => storage.objects.set(`files/${fileId}/original`, sizeBytes);

  const run = () => confirm.execute({ owner: OWNER, fileId });

  beforeEach(async () => {
    files = new InMemoryFileRepository();
    storage = new InMemoryFileStorage();
    clock = new AdjustableClock();
    register = new RegisterFileUpload(files, storage, clock);
    previews = new PreviewProcessingSpy();
    confirm = new ConfirmFileUpload(files, storage, clock, previews as unknown as ProcessPendingPreviews);
    fileId = await registerPdf();
  });

  it('confirma un archivo subido', async () => {
    upload(100);

    await expect(run()).resolves.toMatchObject({ id: fileId, status: 'PROCESSING' });
    expect((await files.findById(fileId))?.isConfirmed()).toBe(true);
  });

  it('al confirmar, copia lo subido al contenedor definitivo y lo registra ahí', async () => {
    expect((await files.findById(fileId))?.toSnapshot().bucket).toBe('test-uploads');
    upload(100);

    await run();

    const stored = (await files.findById(fileId))!.toSnapshot();
    expect(stored.bucket).toBe('test-files');
    expect(stored.key).toMatch(new RegExp(`^files/${fileId}/[0-9a-f-]{36}/original$`));
    expect([...storage.kept]).toEqual([[stored.key, 100]]);
  });

  it('si falla la copia, el registro sigue sin confirmar y en subidas', async () => {
    upload(100);
    storage.failing.add('keepObject');

    await expect(run()).rejects.toThrow('Falló el almacenamiento');
    expect((await files.findById(fileId))?.toSnapshot()).toMatchObject({
      uploadConfirmedAt: null,
      bucket: 'test-uploads',
    });
  });

  it('descarta el archivo si lo subido cambió entre la verificación y la copia', async () => {
    upload(100);
    storage.sizeAtCopy = 101;

    await expect(run()).rejects.toThrow(FileSizeMismatch);
    expect(await files.findById(fileId)).toBeNull();
    expect(storage.objects.size).toBe(0);
    expect(storage.kept.size).toBe(0);
  });

  it('confirmar dos veces devuelve el mismo archivo sin volver a mirar el almacenamiento', async () => {
    upload(100);
    await run();
    storage.failing.add('statObject');

    await expect(run()).resolves.toMatchObject({ id: fileId });
  });

  it('confirma después de 24 horas si el archivo sigue disponible', async () => {
    upload(100);
    clock.advanceSeconds(25 * 3600);

    await expect(run()).resolves.toMatchObject({ id: fileId });
  });

  it('rechaza un id inexistente o de otra entidad', async () => {
    upload(100);

    await expect(confirm.execute({ owner: OWNER, fileId: 'otro' })).rejects.toThrow(FileNotFound);
    await expect(confirm.execute({ owner: { ...OWNER, entityId: 2 }, fileId })).rejects.toThrow(FileNotFound);
  });

  it('trata como inexistente un archivo de otro tipo, sin confirmarlo ni copiarlo', async () => {
    upload(100);

    await expect(confirm.execute({ owner: OWNER, fileId, documentType: 'PURCHASE_ORDER' })).rejects.toThrow(
      FileNotFound,
    );
    expect((await files.findById(fileId))?.isConfirmed()).toBe(false);
    expect(storage.kept.size).toBe(0);
    await expect(confirm.execute({ owner: OWNER, fileId, documentType: 'REQUEST_PDF' })).resolves.toMatchObject({
      id: fileId,
    });
  });

  it('rechaza un archivo que no se subió y conserva el registro', async () => {
    await expect(run()).rejects.toThrow(FileNotUploaded);
    expect(await files.findById(fileId)).not.toBeNull();
  });

  it('descarta registro y objeto si el tamaño no coincide, y libera el grupo', async () => {
    upload(99);

    await expect(run()).rejects.toThrow(FileSizeMismatch);
    expect(await files.findById(fileId)).toBeNull();
    expect(storage.objects.size).toBe(0);
    expect(storage.kept.size).toBe(0);
    await expect(registerPdf()).resolves.not.toBe(fileId);
  });

  it('si no puede borrar la copia propia, igual responde por el motivo del intento', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    upload(100);
    storage.sizeAtCopy = 101;
    storage.failing.add('deleteKept');

    await expect(run()).rejects.toThrow(FileSizeMismatch);
    expect(await files.findById(fileId)).toBeNull();
  });

  it.each(['statObject', 'deleteUpload'] as const)('si falla %s, falla sin cambiar nada', async (operation) => {
    upload(99);
    storage.failing.add(operation);

    await expect(run()).rejects.toThrow('Falló el almacenamiento');
    expect((await files.findById(fileId))?.isConfirmed()).toBe(false);
    expect(storage.objects.size).toBe(1);
  });

  describe('vista previa', () => {
    it('al confirmar dispara una pasada de la cola, sin esperarla', async () => {
      upload(100);

      await run();

      expect(previews.calls).toBe(1);
    });

    it('si la cola no puede arrancar, la confirmación vale igual y se informa', async () => {
      upload(100);
      previews.failWith = new Error('base caída');
      const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

      await expect(run()).resolves.toMatchObject({ id: fileId, status: 'PROCESSING' });
      await new Promise((resolve) => setImmediate(resolve));

      expect((await files.findById(fileId))?.isConfirmed()).toBe(true);
      expect(error).toHaveBeenCalledWith(expect.stringContaining('base caída'));
      error.mockRestore();
    });

    it('no la dispara si ya estaba confirmado ni si la confirmación no prospera', async () => {
      await expect(run()).rejects.toThrow(FileNotUploaded);
      upload(100);
      await run();
      previews.calls = 0;

      await run();

      expect(previews.calls).toBe(0);
    });
  });
});
