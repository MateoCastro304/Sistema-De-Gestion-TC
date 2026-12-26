import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('PATCH /quotations/:quotationId/items/:itemId', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;
  let quotationId: number;
  let itemId: number;
  let partId: number;
  let quoteRequestId: number;
  let path: string;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
    const { factory, quote, quoteRequest } = await createQuotationContext(api.userId);
    const part = await createPart({
      factoryId: factory.id,
      createdByUserId: api.userId,
      drawingNumber: 'P-450',
      revision: 'B',
    });
    const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
    quotationId = quote.id;
    itemId = item.id;
    partId = part.id;
    quoteRequestId = quoteRequest.id;
    path = `/quotations/${quotationId}/items/${itemId}`;
  });

  describe('cambios aplicados', () => {
    it('reemplaza la lista de procesos propios sin reutilizar el número eliminado', async () => {
      await getPrisma().quotedOwnProcess.create({
        data: {
          quoteItemId: itemId,
          id: 2,
          processTypeId: refs.processType.id,
          description: 'Perforado',
          hoursPerUnit: 1,
          hourlyRate: 2000,
          costPerUnit: 2000,
        },
      });
      await getPrisma().quoteItem.update({ where: { id: itemId }, data: { lastOwnProcessId: 2 } });
      const body = {
        ownProcesses: [
          { id: 1, processTypeId: refs.processType.id, description: 'Torneado', hoursPerUnit: 2, hourlyRate: 2000 },
          { processTypeId: refs.processType.id, description: 'Rectificado', hoursPerUnit: 0.5, hourlyRate: 2210 },
        ],
      };

      const res = await api.patch(path).send(body);

      const quotation = expectData(res, 200);
      const item = quotation.items.find((i: { id: number }) => i.id === itemId);
      expect(item.ownProcesses.map((p: { id: number }) => p.id)).toEqual([1, 3]);
      expect(item.ownProcesses[0]).toMatchObject({ id: 1, hoursPerUnit: 2, hourlyRate: 2000, costPerUnit: 4000 });
      expect(item.material.cost).toBe(10000);
      const stored = await getPrisma().quotedOwnProcess.findMany({
        where: { quoteItemId: itemId },
        orderBy: { id: 'asc' },
      });
      expect(stored.map((p) => p.id)).toEqual([1, 3]);
    });

    it('cambia la cantidad y recalcula los costos por unidad, no los de lote', async () => {
      const res = await api.patch(path).send({ quantity: 10 });

      const quotation = expectData(res, 200);
      const item = quotation.items.find((i: { id: number }) => i.id === itemId);
      expect(item.quantity).toBe(10);
      expect(item.costs).toEqual({
        batchCost: 10000,
        unitCost: 1000,
        ownCost: 20000,
        componentsCost: 0,
        totalCost: 20000,
      });
      const stored = await getPrisma().quoteItem.findUniqueOrThrow({ where: { id: itemId } });
      expect(stored.quantity).toBe(10);
      expect(Number(stored.batchCost)).toBe(10000);
      expect(Number(stored.totalCost)).toBe(20000);
    });

    it('reemplaza la lista completa de archivos y los asocia a la pieza', async () => {
      const kept = await createFile({ quoteRequestId, uploadedByUserId: api.userId, partId });
      await getPrisma().quotedItemFile.create({ data: { quoteItemId: itemId, fileId: kept.id } });
      const first = await createFile({ quoteRequestId, uploadedByUserId: api.userId });
      const second = await createFile({ quoteRequestId, uploadedByUserId: api.userId });

      const res = await api.patch(path).send({ documentIds: [first.id, second.id] });

      const quotation = expectData(res, 200);
      const item = quotation.items.find((i: { id: number }) => i.id === itemId);
      expect(item.documents.map((d: { id: string }) => d.id).sort()).toEqual([first.id, second.id].sort());
      const links = await getPrisma().quotedItemFile.findMany({ where: { quoteItemId: itemId } });
      expect(links.map((l) => l.fileId).sort()).toEqual([first.id, second.id].sort());
      const files = await getPrisma().file.findMany({ where: { id: { in: [first.id, second.id] } } });
      expect(files.map((f) => f.partId)).toEqual([partId, partId]);
    });
  });

  describe('rechazos', () => {
    it.each([
      ['type', { type: 'SINGLE_PART' }],
      ['part', { part: { mode: 'EXISTING', partId: 1 } }],
    ])('responde 400 al modificar %s e informa ese campo', async (field, body) => {
      const before = await snapshotQuotingDb();

      const res = await api.patch(path).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field, message: expect.any(String) }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 400 con details sobre body si el cuerpo está vacío', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.patch(path).send({});

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field: 'body', message: expect.any(String) }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 QUOTATION_ITEM_NOT_FOUND si el ítem no existe', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.patch(`/quotations/${quotationId}/items/999999`).send({ description: 'Nueva' });

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_ITEM_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
