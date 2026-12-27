import { INestApplication } from '@nestjs/common';

import { ClockPort } from '../../../src/shared/clock/clock.port';
import { ProcessPendingPreviews } from '../../../src/subsystems/files/core/application/use-cases/process-pending-previews.use-case';
import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { PreviewGeneratorPort } from '../../../src/subsystems/files/core/domain/ports/preview-generator.port';
import { expectData } from '../../shared/contract/envelopes';
import { aFileBody, createFile } from '../../shared/factories/file.factory';
import { clearQuotingTables, createQuotationRequest } from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { FakePreviewGenerator } from '../../shared/fakes/preview-generator.fake';
import { MutableClock } from '../../shared/fakes/mutable-clock';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const SIZE = 245760;
const START = '2026-11-20T15:50:00.000Z';
const MINUTE = 60 * 1000;
const WAIT_LIMIT = 10_000;
const DRAIN_ROUNDS = 10;

type PreviewStatusName = 'PROCESSING' | 'READY' | 'NO_PREVIEW';

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Espera, con un máximo, a que se cumpla la condición. */
async function waitFor(condition: () => boolean | Promise<boolean>, what: string): Promise<void> {
  const deadline = Date.now() + WAIT_LIMIT;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await sleep(50);
  }
  throw new Error(`No ocurrió a tiempo: ${what}`);
}

async function previewStatusOf(fileId: string): Promise<string> {
  const row = await getPrisma().file.findUniqueOrThrow({ where: { id: fileId }, include: { previewStatus: true } });
  return row.previewStatus.name;
}

describe('Procesamiento de las vistas previas', () => {
  let app: INestApplication;
  let api: Api;
  let requestId: number;
  let processor: ProcessPendingPreviews;
  const storage = new FakeFileStorage();
  const generator = new FakePreviewGenerator();
  const clock = new MutableClock(START);

  beforeAll(async () => {
    app = await startTestApp([
      { provide: FileStoragePort, useValue: storage },
      { provide: PreviewGeneratorPort, useValue: generator },
      { provide: ClockPort, useValue: clock },
    ]);
    processor = app.get(ProcessPendingPreviews);
    api = await signInAs(app, 'ERP');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    generator.reset();
    clock.set(START);
    await clearQuotingTables();
    requestId = (await createQuotationRequest({ userId: api.userId })).id;
  });

  /** Archivos confirmados cuya vista previa sigue pendiente. */
  const pendingCount = () =>
    getPrisma().file.count({ where: { uploadConfirmedAt: { not: null }, previewStatus: { name: 'PROCESSING' } } });

  describe('flujo de un archivo', () => {
    it('el alta, la subida, la confirmación y el procesamiento dejan el archivo READY con miniatura', async () => {
      const fileName = 'EDA-PL-1043 Eje transmisión.dwg';
      const documentsUrl = `/quotation-requests/${requestId}/documents`;

      const created = expectData(
        await api.post(documentsUrl).send(aFileBody({ fileName, mimeType: 'application/acad', sizeBytes: SIZE })),
        201,
      );
      const registered = await getPrisma().file.findUniqueOrThrow({ where: { id: created.file.id } });
      storage.upload(registered.s3Key, SIZE);
      const confirmed = await api.post(`${documentsUrl}/${created.file.id}/confirm`);
      await processor.execute();
      await waitFor(async () => (await previewStatusOf(created.file.id)) === 'READY', 'el archivo pasa a READY');
      const resource = await api.get(`/files/${created.file.id}`);
      const preview = await api.get(`/files/${created.file.id}/preview`);

      expect(created.file).toMatchObject({ status: 'PROCESSING', thumbnailUrl: null });
      expect(expectData(confirmed, 200)).toMatchObject({
        id: created.file.id,
        status: 'PROCESSING',
        thumbnailUrl: null,
      });
      const stored = await getPrisma().file.findUniqueOrThrow({ where: { id: created.file.id } });
      expect(stored.thumbnailKey).toMatch(new RegExp(`^derivatives/${stored.id}/`));
      expect(stored.previewKey).toMatch(new RegExp(`^derivatives/${stored.id}/`));
      expect(stored.previewFormat).toBe('PDF');
      expect(stored.processedAt).not.toBeNull();
      expect(expectData(resource, 200)).toEqual({
        id: stored.id,
        type: 'DRAWING',
        category: 'TWO_D',
        fileName,
        extension: 'dwg',
        sizeBytes: SIZE,
        status: 'READY',
        thumbnailUrl: `https://files.test/${stored.thumbnailKey}`,
        hasPrintable: false,
        partId: null,
      });
      expect(expectData(preview, 200)).toMatchObject({
        category: 'TWO_D',
        previewFormat: 'PDF',
        url: `https://files.test/${stored.previewKey}`,
      });
      expect(generator.callsOf(stored.id)).toEqual([
        {
          fileId: stored.id,
          extension: 'dwg',
          originalKey: stored.s3Key,
          thumbnailKey: stored.thumbnailKey,
          previewKey: stored.previewKey,
        },
      ]);
    });
  });

  describe('recuperación', () => {
    it.each([
      ['vencido, se retoma', 11, true],
      ['vigente, no se retoma', 5, false],
    ])('con un bloqueo %s', async (_name, lockedMinutesAgo, retaken) => {
      const file = await createFile({
        quoteRequestId: requestId,
        uploadedByUserId: api.userId,
        previewStatus: 'PROCESSING',
        processingAttempts: 1,
        processingLockedAt: new Date(clock.now().getTime() - lockedMinutesAgo * MINUTE),
      });
      const before = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });

      await processor.execute();

      if (retaken) {
        await waitFor(async () => (await previewStatusOf(file.id)) === 'READY', 'el bloqueo vencido se retoma');
        expect(generator.callsOf(file.id)).toHaveLength(1);
        const stored = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
        expect(stored.thumbnailKey).not.toBeNull();
        expect(stored.previewKey).not.toBeNull();
      } else {
        expect(generator.callsOf(file.id)).toHaveLength(0);
        expect(await previewStatusOf(file.id)).toBe('PROCESSING');
        expect(await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } })).toEqual(before);
      }
    });
  });

  describe('cola', () => {
    type PendingFile = { status: PreviewStatusName; confirmed: boolean };
    const pending: PendingFile = { status: 'PROCESSING', confirmed: true };

    it.each([
      {
        name: 'toma solo los archivos confirmados',
        files: [{ status: 'PROCESSING', confirmed: false }, pending] as PendingFile[],
        executions: 1,
        overlap: false,
        calls: [0, 1],
        final: ['PROCESSING', 'READY'],
      },
      {
        name: 'no vuelve a procesar un archivo ya resuelto',
        files: [
          { status: 'READY', confirmed: true },
          { status: 'NO_PREVIEW', confirmed: true },
        ] as PendingFile[],
        executions: 1,
        overlap: false,
        calls: [0, 0],
        final: ['READY', 'NO_PREVIEW'],
      },
      {
        name: 'procesa una sola vez un archivo aunque dos ejecuciones corran a la vez',
        files: [pending],
        executions: 2,
        overlap: true,
        calls: [1],
        final: ['READY'],
      },
      {
        name: 'convierte un archivo por vez y sin duplicados cuando hay varios pendientes',
        files: [pending, pending, pending],
        executions: 2,
        overlap: true,
        calls: [1, 1, 1],
        final: ['READY', 'READY', 'READY'],
      },
    ])('$name', async ({ files, executions, overlap, calls, final }) => {
      const created: Awaited<ReturnType<typeof createFile>>[] = [];
      for (const file of files) {
        created.push(
          await createFile({
            quoteRequestId: requestId,
            uploadedByUserId: api.userId,
            previewStatus: file.status,
            confirmed: file.confirmed,
          }),
        );
      }
      const before = await getPrisma().file.findMany({ orderBy: { id: 'asc' } });

      if (overlap) {
        const release = generator.hold();
        const runs: Promise<unknown>[] = [];
        try {
          for (let run = 0; run < executions; run++) runs.push(processor.execute());
          await waitFor(() => generator.calls.length >= 1, 'empieza la primera conversión');
          await sleep(300);
          expect(generator.calls).toHaveLength(1);
        } finally {
          release();
          await Promise.allSettled(runs);
        }
        await Promise.all(runs);
      } else {
        await processor.execute();
      }
      for (let round = 0; round < DRAIN_ROUNDS && (await pendingCount()) > 0; round++) {
        await processor.execute();
      }

      expect(generator.peakInFlight).toBeLessThanOrEqual(1);
      for (const [index, file] of created.entries()) {
        expect(generator.callsOf(file.id)).toHaveLength(calls[index]);
        expect(await previewStatusOf(file.id)).toBe(final[index]);
        if (calls[index] === 0) {
          const unchanged = before.find((row) => row.id === file.id);
          expect(await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } })).toEqual(unchanged);
        }
      }
    });
  });
});
