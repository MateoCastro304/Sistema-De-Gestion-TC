import { Logger } from '@nestjs/common';
import { AdjustableClock } from './test-support/files-fakes';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { PreviewGenerationFailed } from '../../domain/errors/preview-generation-failed.error';
import { PreviewGeneratorUnavailable } from '../../domain/errors/preview-generator-unavailable.error';
import { ProcessPendingPreviews } from './process-pending-previews.use-case';

/** Un archivo confirmado que espera su vista previa. */
const WAITING = { previewStatus: 'PROCESSING', thumbnailKey: null } as const;

describe('ProcessPendingPreviews', () => {
  let world: FilesWorld;
  let clock: AdjustableClock;
  let processor: ProcessPendingPreviews;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    world = new FilesWorld();
    clock = new AdjustableClock();
    processor = new ProcessPendingPreviews(world.files, world.generator, clock);
  });

  afterEach(() => jest.restoreAllMocks());

  const snapshotOf = async (id: string) => {
    const file = await world.files.findById(id);
    if (!file) throw new Error(`No está el archivo ${id}`);
    return file.toSnapshot();
  };

  describe('resultado del conversor', () => {
    it('con éxito deja el archivo listo, con las claves que pidió', async () => {
      const file = world.file({ ...WAITING, extension: 'dwg' });

      await processor.execute();

      expect(world.generator.calls).toEqual([
        {
          fileId: file.getId(),
          extension: 'dwg',
          originalKey: `files/${file.getId()}/original`,
          thumbnailKey: `derivatives/${file.getId()}/thumbnail.png`,
          previewKey: `derivatives/${file.getId()}/preview.pdf`,
        },
      ]);
      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'READY',
        previewFormat: 'PDF',
        thumbnailKey: `derivatives/${file.getId()}/thumbnail.png`,
        previewKey: `derivatives/${file.getId()}/preview.pdf`,
        processedAt: clock.now(),
        processingLockedAt: null,
        processingAttempts: 1,
      });
    });

    it('guarda el imprimible que devuelve el conversor', async () => {
      const file = world.file({ ...WAITING, extension: 'step', documentType: 'MODEL_3D' });
      world.generator.program(file.getId(), { printableKey: `derivatives/${file.getId()}/printable.pdf` });

      await processor.execute();

      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'READY',
        printableKey: `derivatives/${file.getId()}/printable.pdf`,
      });
    });

    it('sin miniatura en la respuesta no hay vista previa lista', async () => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), { thumbnailKey: null });

      await processor.execute();

      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: 'NO_PREVIEW', thumbnailKey: null });
    });

    it('una falla definitiva deja el archivo sin vista previa, con el error, y no se reintenta', async () => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), new PreviewGenerationFailed('Archivo corrupto'));

      await processor.execute();
      await processor.execute();

      expect(world.generator.calls).toHaveLength(1);
      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processingError: 'Archivo corrupto',
        processingAttempts: 1,
        processedAt: clock.now(),
      });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Archivo corrupto'));
    });

    it('un error inesperado se trata como falla de infraestructura', async () => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), new Error('socket hang up'));

      await processor.execute();

      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'PROCESSING',
        processingError: 'socket hang up',
        processingAttempts: 1,
      });
    });
  });

  describe('reintentos', () => {
    it('no reintenta antes de la espera y sí al cumplirse', async () => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), new PreviewGeneratorUnavailable('timeout'), {});

      await processor.execute();
      clock.advanceSeconds(59);
      await processor.execute();
      expect(world.generator.calls).toHaveLength(1);

      clock.advanceSeconds(1);
      await processor.execute();

      expect(world.generator.calls).toHaveLength(2);
      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: 'READY', processingAttempts: 2 });
    });

    it.each([
      [
        '95.a: los cuatro intentos fallan por infraestructura',
        [new PreviewGeneratorUnavailable('timeout')],
        4,
        'NO_PREVIEW',
      ],
      [
        '95.b: tres fallos y el cuarto intento exitoso',
        [
          new PreviewGeneratorUnavailable('503'),
          new PreviewGeneratorUnavailable('503'),
          new PreviewGeneratorUnavailable('503'),
          {},
        ],
        4,
        'READY',
      ],
      [
        '95.d: un fallo de infraestructura y después un 422',
        [new PreviewGeneratorUnavailable('503'), new PreviewGenerationFailed('Corrupto')],
        2,
        'NO_PREVIEW',
      ],
    ])('secuencia %s', async (_caso, outcomes, calls, status) => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), ...outcomes);

      for (let round = 0; round < 6; round += 1) {
        await processor.execute();
        clock.advanceSeconds(15 * 60);
      }

      expect(world.generator.calls).toHaveLength(calls);
      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: status, processingAttempts: calls });
      if (status === 'NO_PREVIEW') {
        expect(warn).toHaveBeenCalledWith(expect.stringContaining(file.getId()));
      }
    });
  });

  describe('qué toma', () => {
    it('solo los confirmados que siguen sin resolver', async () => {
      world.file({ ...WAITING, confirmed: false });
      world.file({ previewStatus: 'READY' });
      world.file({ previewStatus: 'NO_PREVIEW', thumbnailKey: null });

      await processor.execute();

      expect(world.generator.calls).toEqual([]);
    });

    it('procesa todos los pendientes, del más antiguo al más nuevo', async () => {
      const newer = world.file({ ...WAITING, createdAt: new Date('2026-02-01T00:00:00Z') });
      const older = world.file({ ...WAITING, createdAt: new Date('2026-01-01T00:00:00Z') });

      await processor.execute();

      expect(world.generator.calls.map((call) => call.fileId)).toEqual([older.getId(), newer.getId()]);
    });
  });

  describe('formato sin conversor', () => {
    it('un SLDPRT pasa a sin vista previa sin llamar al conversor', async () => {
      const file = world.file({ ...WAITING, extension: 'sldprt', documentType: 'MODEL_3D' });

      await processor.execute();

      expect(world.generator.calls).toEqual([]);
      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processingError: 'Formato sin conversor: SLDPRT',
        processedAt: clock.now(),
      });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('sldprt'));
    });
  });

  describe('sin conversor configurado', () => {
    it('no toma ningún archivo y no escribe nada: esperan en PROCESSING', async () => {
      const file = world.file(WAITING);
      const before = await snapshotOf(file.getId());
      world.generator.configured = false;

      await processor.execute();

      expect(world.generator.calls).toEqual([]);
      expect(await snapshotOf(file.getId())).toEqual(before);
    });

    it('al configurarlo, los procesa con todos sus intentos', async () => {
      const file = world.file(WAITING);
      world.generator.configured = false;
      await processor.execute();
      world.generator.configured = true;

      await processor.execute();

      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: 'READY', processingAttempts: 1 });
    });
  });

  describe('una conversión a la vez', () => {
    it('una segunda ejecución que llega con otra en curso sale sin hacer nada', async () => {
      const file = world.file(WAITING);
      let nested: Promise<void> | null = null;
      world.generator.duringGenerate = async () => {
        nested = processor.execute();
        await nested;
      };

      await processor.execute();

      expect(world.generator.calls).toHaveLength(1);
      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: 'READY', processingAttempts: 1 });
    });

    it('si una ejecución falla, la siguiente puede correr y retoma el archivo cuando vence su bloqueo', async () => {
      const file = world.file(WAITING);
      jest.spyOn(world.files, 'saveProcessing').mockRejectedValueOnce(new Error('base caída'));

      await expect(processor.execute()).rejects.toThrow('base caída');
      clock.advanceSeconds(10 * 60);
      await processor.execute();

      expect(world.generator.calls).toHaveLength(2);
      expect(await snapshotOf(file.getId())).toMatchObject({ previewStatus: 'READY', processingAttempts: 2 });
    });
  });
});
