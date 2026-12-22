import { AdjustableClock } from './test-support/files-fakes';
import { FilesWorld } from '../../../infrastructure/persistence/in-memory/files-world';
import { PreviewGenerationFailed } from '../../domain/errors/preview-generation-failed.error';
import { PreviewGeneratorNotConfigured } from '../../domain/errors/preview-generator-not-configured.error';
import { PreviewGeneratorUnavailable } from '../../domain/errors/preview-generator-unavailable.error';
import { ProcessPendingPreviews } from './process-pending-previews.use-case';

/** Un archivo confirmado que espera su vista previa. */
const WAITING = { previewStatus: 'PROCESSING', thumbnailKey: null } as const;

describe('ProcessPendingPreviews', () => {
  let world: FilesWorld;
  let clock: AdjustableClock;
  let processor: ProcessPendingPreviews;

  beforeEach(() => {
    world = new FilesWorld();
    clock = new AdjustableClock();
    processor = new ProcessPendingPreviews(world.files, world.generator, clock);
  });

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
    it.each([
      [1, 1],
      [2, 5],
      [3, 15],
    ])('tras la falla de infraestructura número %i espera %i minutos', async (failures, minutes) => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), new PreviewGeneratorUnavailable('503'));

      for (let failure = 1; failure <= failures; failure += 1) {
        await processor.execute();
        if (failure < failures) clock.advanceSeconds(15 * 60);
      }

      const snapshot = await snapshotOf(file.getId());
      expect(snapshot).toMatchObject({ previewStatus: 'PROCESSING', processingAttempts: failures });
      expect(snapshot.nextAttemptAt).toEqual(new Date(clock.now().getTime() + minutes * 60_000));
    });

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

    it('a la cuarta falla de infraestructura queda sin vista previa', async () => {
      const file = world.file(WAITING);
      world.generator.program(file.getId(), new PreviewGeneratorUnavailable('timeout'));

      for (let attempt = 1; attempt <= 4; attempt += 1) {
        await processor.execute();
        clock.advanceSeconds(15 * 60);
      }
      await processor.execute();

      expect(world.generator.calls).toHaveLength(4);
      expect(await snapshotOf(file.getId())).toMatchObject({
        previewStatus: 'NO_PREVIEW',
        processingAttempts: 4,
        processingError: 'timeout',
      });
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

    it.each([
      ['vencido a los 10 minutos exactos', 10, true],
      ['vigente a los 9 minutos', 9, false],
    ])('con un bloqueo %s', async (_caso, minutesAgo, retaken) => {
      const file = world.file({
        ...WAITING,
        processingAttempts: 1,
        processingLockedAt: new Date(clock.now().getTime() - minutesAgo * 60_000),
      });

      await processor.execute();

      expect(world.generator.calls.filter((call) => call.fileId === file.getId())).toHaveLength(retaken ? 1 : 0);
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
    });
  });

  describe('sin conversor configurado', () => {
    it('el archivo espera en PROCESSING sin gastar intentos y no se sigue con los demás', async () => {
      const first = world.file({ ...WAITING, createdAt: new Date('2026-01-01T00:00:00Z') });
      const second = world.file({ ...WAITING, createdAt: new Date('2026-02-01T00:00:00Z') });
      world.generator.program(first.getId(), new PreviewGeneratorNotConfigured());

      await processor.execute();

      expect(world.generator.calls).toHaveLength(1);
      expect(await snapshotOf(first.getId())).toMatchObject({
        previewStatus: 'PROCESSING',
        processingAttempts: 0,
        processingLockedAt: null,
        nextAttemptAt: null,
      });
      expect(await snapshotOf(second.getId())).toMatchObject({ processingAttempts: 0 });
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
