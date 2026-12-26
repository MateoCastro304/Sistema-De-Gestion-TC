import { INestApplication } from '@nestjs/common';
import { setTimeout as delay } from 'node:timers/promises';

import { PrismaClientProvider } from '../../../src/shared/infrastructure/prisma/prisma-client.provider';
import { TransactionManagerPort } from '../../../src/shared/transaction/transaction-manager.port';
import { HoldFile } from '../../../src/subsystems/files/core/application/use-cases/hold-file.use-case';
import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { PurgeUnusedPurchaseOrderDocuments } from '../../../src/subsystems/quoting/core/application/use-cases/quote/purge-unused-purchase-order-documents.use-case';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { ageFile, ageUploadConfirmation, snapshotFilesDb } from '../../shared/factories/file.factory';
import {
  agreedLines,
  aPurchaseOrderBody,
  clearPurchaseOrderTables,
  createQuotationToAward,
  SeededItem,
  snapshotPurchaseOrderState,
} from '../../shared/factories/purchase-order.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const SIZE = 184320;
const HOUR = 60 * 60 * 1000;
const FILE_NAME = 'OC 4587 EDASA.pdf';

/**
 * Fecha de Córdoba (`AAAA-MM-DD`) a `days` días de hoy. El plazo de la limpieza se mide contra la hora real,
 * así que el reloj no se fija: las fechas de la cotización y de la orden se arman alrededor del día de la corrida.
 */
const dayFromToday = (days: number): string =>
  new Date(Date.now() - 3 * HOUR + days * 24 * HOUR).toISOString().slice(0, 10);

describe('Limpieza de documentos de orden de compra sin usar', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;
  let quoteId: number;
  let items: SeededItem[];
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
  });

  afterAll(async () => {
    await clearPurchaseOrderTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    await clearPurchaseOrderTables();
    refs = await createItemRefs();
    const seeded = await createQuotationToAward({
      userId: api.userId,
      refs,
      quotedAt: dayFromToday(-10),
      expiresAt: dayFromToday(20),
    });
    quoteId = seeded.quote.id;
    items = seeded.items;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const purge = () => app.get(PurgeUnusedPurchaseOrderDocuments).execute();
  const documentsUrl = () => `/quotations/${quoteId}/purchase-order-documents`;
  const orderUrl = () => `/quotations/${quoteId}/purchase-order`;
  const orderBody = (documentId: string) =>
    aPurchaseOrderBody(documentId, agreedLines(items), { date: dayFromToday(-1) });

  /** Pide la subida, sube el original y la confirma por la API: la copia definitiva queda en el almacenamiento. */
  async function confirmedDocument() {
    const res = await api
      .post(documentsUrl())
      .send({ fileName: FILE_NAME, mimeType: 'application/pdf', sizeBytes: SIZE });
    const { file } = expectData(res, 201);
    const requested = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
    storage.upload(requested.s3Key, SIZE);
    expectData(await api.post(`${documentsUrl()}/${requested.id}/confirm`), 200);
    const confirmed = await getPrisma().file.findUniqueOrThrow({ where: { id: requested.id } });
    return { id: confirmed.id, uploadKey: requested.s3Key, keptKey: confirmed.s3Key };
  }

  /** Un documento confirmado hace `hours` horas. */
  async function documentConfirmedHoursAgo(hours: number) {
    const document = await confirmedDocument();
    await ageUploadConfirmation(document.id, hours * HOUR);
    return document;
  }

  /** Hace fallar el borrado de las copias de un archivo; las de los demás se borran. */
  function failDeletionOf(fileId: string) {
    const deleteKept = storage.deleteKept.bind(storage);
    return jest
      .spyOn(storage, 'deleteKept')
      .mockImplementation((key) =>
        key.includes(fileId) ? Promise.reject(new Error('Falla simulada del almacenamiento')) : deleteKept(key),
      );
  }

  const storedFileIds = async () => (await getPrisma().file.findMany()).map((file) => file.id).sort();

  describe('PurgeUnusedPurchaseOrderDocuments', () => {
    it('elimina el registro, la copia definitiva y lo subido de un documento sin usar de más de 24 horas', async () => {
      const document = await documentConfirmedHoursAgo(25);
      // La URL de subida sigue vigente un rato: el original puede volver a llegar después de confirmar.
      storage.upload(document.uploadKey, SIZE);

      const result = await purge();

      expect(result).toEqual({ purged: 1, failed: 0 });
      expect(await getPrisma().file.count()).toBe(0);
      expect(storage.keptKeys()).toEqual([]);
      expect(storage.deletedUploads).toContain(document.uploadKey);
      expect(storage.hasUpload(document.uploadKey)).toBe(false);
    });

    it('conserva el que usa una orden de compra y el de menos de 24 horas', async () => {
      const used = await confirmedDocument();
      const recent = await confirmedDocument();
      const unused = await confirmedDocument();
      expectData(await api.post(orderUrl()).send(orderBody(used.id)), 201);
      await ageUploadConfirmation(used.id, 25 * HOUR);
      await ageUploadConfirmation(unused.id, 25 * HOUR);
      // Pedido hace dos días y confirmado hace 23 horas: el plazo cuenta desde la confirmación.
      await ageFile(recent.id, 48 * HOUR);
      await ageUploadConfirmation(recent.id, 23 * HOUR);
      const usedBefore = await getPrisma().file.findUniqueOrThrow({ where: { id: used.id } });

      const result = await purge();

      expect(result).toEqual({ purged: 1, failed: 0 });
      expect(await storedFileIds()).toEqual([used.id, recent.id].sort());
      expect(storage.keptKeys().sort()).toEqual([used.keptKey, recent.keptKey].sort());
      expect(await getPrisma().file.findUniqueOrThrow({ where: { id: used.id } })).toEqual(usedBefore);
      const res = await api.get(`/quotations/${quoteId}`);
      expect(expectData(res, 200).purchaseOrder.document).toEqual({
        id: used.id,
        type: 'PURCHASE_ORDER',
        category: 'TWO_D',
        fileName: FILE_NAME,
        extension: 'pdf',
        sizeBytes: SIZE,
        status: 'PROCESSING',
        thumbnailUrl: null,
        hasPrintable: false,
        partId: null,
      });
    });

    it('sigue con los demás si falla el borrado de uno y lo elimina en la corrida siguiente', async () => {
      const failing = await documentConfirmedHoursAgo(25);
      await documentConfirmedHoursAgo(25);
      const failure = failDeletionOf(failing.id);

      const first = await purge();

      expect(first).toEqual({ purged: 1, failed: 1 });
      expect(await storedFileIds()).toEqual([failing.id]);
      expect(storage.keptKeys()).toEqual([failing.keptKey]);
      failure.mockRestore();

      const second = await purge();

      expect(second).toEqual({ purged: 1, failed: 0 });
      expect(await getPrisma().file.count()).toBe(0);
      expect(storage.keptKeys()).toEqual([]);
    });

    it('conserva un documento sin usar que alguien descargó, con su copia y el registro de la descarga', async () => {
      const document = await documentConfirmedHoursAgo(25);
      expectData(await api.get(`/files/${document.id}/download`), 200);
      const before = await snapshotFilesDb();
      expect(before.downloads).toHaveLength(1);

      const result = await purge();

      expect(result).toEqual({ purged: 0, failed: 0 });
      expect(await snapshotFilesDb()).toEqual(before);
      expect(storage.keptKeys()).toEqual([document.keptKey]);
    });
  });

  describe('PurgeUnusedPurchaseOrderDocuments junto al registro de la orden de compra', () => {
    it('hace rechazar el registro de una orden con un documento que la limpieza ya reservó', async () => {
      const document = await documentConfirmedHoursAgo(25);
      failDeletionOf(document.id);
      expect(await purge()).toEqual({ purged: 0, failed: 1 });
      const before = await snapshotPurchaseOrderState();

      const res = await api.post(orderUrl()).send(orderBody(document.id));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'documentId', message: 'El documento no se subió o no es de esta cotización: adjuntalo de nuevo' },
      ]);
      expect(await snapshotPurchaseOrderState()).toEqual(before);
    });

    it('espera a que termine el registro que tiene bloqueado el documento y lo conserva', async () => {
      const document = await documentConfirmedHoursAgo(25);
      let markLocked!: () => void;
      const locked = new Promise<void>((resolve) => (markLocked = resolve));
      let commit!: () => void;
      const gate = new Promise<void>((resolve) => (commit = resolve));
      // Lo que hace el registro de la orden: bloquea el documento y guarda la orden sin cerrar la transacción.
      const registration = app.get(TransactionManagerPort).runInTransaction(async () => {
        const held = await app.get(HoldFile).execute({
          owner: { entityType: 'QUOTE', entityId: quoteId },
          fileId: document.id,
          documentType: 'PURCHASE_ORDER',
        });
        await app
          .get(PrismaClientProvider)
          .current()
          .purchaseOrder.create({
            data: {
              quoteId,
              type: 'FORMAL',
              number: '4587',
              date: new Date(dayFromToday(-1)),
              documentFileId: document.id,
              registeredByUserId: api.userId,
            },
          });
        markLocked();
        await gate;
        return held;
      });
      await Promise.race([locked, registration]);

      let finished = false;
      // La limpieza arranca fuera de la transacción: con otra conexión.
      const purging = purge().finally(() => (finished = true));
      await delay(500);
      const finishedWhileOpen = finished;
      commit();
      const held = await registration;
      const result = await purging;

      expect(held).toBe(true);
      expect(finishedWhileOpen).toBe(false);
      expect(result).toEqual({ purged: 0, failed: 0 });
      expect(await storedFileIds()).toEqual([document.id]);
      expect(storage.keptKeys()).toEqual([document.keptKey]);
      expect(expectData(await api.get(`/files/${document.id}`), 200).id).toBe(document.id);
      const order = await getPrisma().purchaseOrder.findUniqueOrThrow({ where: { quoteId } });
      expect(order.documentFileId).toBe(document.id);
    });
  });
});
