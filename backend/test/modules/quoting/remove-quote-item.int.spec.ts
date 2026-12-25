import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createAssembly, createSubassembly } from '../../shared/factories/assembly.factory';
import { createPart } from '../../shared/factories/part.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('DELETE /quotations/:quotationId/items/:itemId', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;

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
  });

  describe('eliminación', () => {
    it('elimina el ítem y su pieza única, y deja sin pieza a los archivos', async () => {
      const { factory, quote, quoteRequest } = await createQuotationContext(api.userId);
      const part = await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
      });
      const file = await createFile({
        quoteRequestId: quoteRequest.id,
        uploadedByUserId: api.userId,
        partId: part.id,
      });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs, fileIds: [file.id] });

      const res = await api.delete(`/quotations/${quote.id}/items/${item.id}`);

      expectNoContent(res);
      expect(await getPrisma().quoteItem.count({ where: { id: item.id } })).toBe(0);
      expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(0);
      expect(await getPrisma().quotedItemFile.count({ where: { fileId: file.id } })).toBe(0);
      const storedFile = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
      expect(storedFile.partId).toBeNull();
    });

    it('conserva la pieza si figura en un ítem de otra cotización', async () => {
      const first = await createQuotationContext(api.userId);
      const part = await createPart({
        factoryId: first.factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-450',
        revision: 'B',
      });
      const removed = await createQuoteItem({ quoteId: first.quote.id, partId: part.id, refs });
      const other = await createQuotationContext(api.userId, {
        existing: { factoryId: first.factory.id, managerId: first.manager.id },
      });
      const kept = await createQuoteItem({ quoteId: other.quote.id, partId: part.id, refs });

      const res = await api.delete(`/quotations/${first.quote.id}/items/${removed.id}`);

      expectNoContent(res);
      expect(await getPrisma().quoteItem.count({ where: { id: removed.id } })).toBe(0);
      expect(await getPrisma().quoteItem.count({ where: { id: kept.id } })).toBe(1);
      expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(1);
    });

    it('renumera los demás ítems, recalcula los totales y conserva las condiciones comerciales', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      const items: Awaited<ReturnType<typeof createQuoteItem>>[] = [];
      for (const drawingNumber of ['P-1', 'P-2', 'P-3']) {
        const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber });
        items.push(await createQuoteItem({ quoteId: quote.id, partId: part.id, refs }));
      }
      await getPrisma().quote.update({
        where: { id: quote.id },
        data: { paymentTerms: 'Cheque a 60 días', downPaymentPercentage: 30 },
      });

      const res = await api.delete(`/quotations/${quote.id}/items/${items[1].id}`);

      expectNoContent(res);
      const quotation = expectData(await api.get(`/quotations/${quote.id}`), 200);
      expect(quotation.items.map((i: { id: number; position: number }) => [i.id, i.position])).toEqual([
        [items[0].id, 1],
        [items[2].id, 2],
      ]);
      expect(quotation.totals).toMatchObject({ subtotal: 30000, finalPrice: 30000 });
      expect(quotation.commercialConditions).toMatchObject({
        paymentTerms: 'Cheque a 60 días',
        downPaymentPercentage: 30,
      });
    });

    it('elimina el conjunto con todos sus niveles y las piezas que solo existían por ellos', async () => {
      const { factory, quote, quoteRequest } = await createQuotationContext(api.userId);
      const options = { quoteId: quote.id, factoryId: factory.id, userId: api.userId, refs };
      const { root, shaft, housing } = await createAssembly(options);
      await createSubassembly(options, root.id);
      const kept = await createQuoteItem({ quoteId: quote.id, partId: housing.partId, refs });
      const file = await createFile({
        quoteRequestId: quoteRequest.id,
        uploadedByUserId: api.userId,
        partId: shaft.partId,
      });
      await getPrisma().quotedItemFile.create({ data: { quoteItemId: shaft.id, fileId: file.id } });

      const res = await api.delete(`/quotations/${quote.id}/items/${root.id}`);

      expectNoContent(res);
      const items = await getPrisma().quoteItem.findMany({ where: { quoteId: quote.id } });
      expect(items.map((item) => item.id)).toEqual([kept.id]);
      const parts = await getPrisma().part.findMany({ where: { factoryId: factory.id } });
      expect(parts.map((part) => part.id)).toEqual([housing.partId]);
      expect(await getPrisma().quotedMaterial.count()).toBe(1);
      expect(await getPrisma().quotedOwnProcess.count()).toBe(1);
      expect(await getPrisma().quotedItemFile.count({ where: { fileId: file.id } })).toBe(0);
      expect((await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } })).partId).toBeNull();
      const quotation = expectData(await api.get(`/quotations/${quote.id}`), 200);
      expect(quotation.items.map((i: { id: number; position: number }) => [i.id, i.position])).toEqual([[kept.id, 1]]);
      expect(quotation.totals).toMatchObject({ subtotal: 15000, finalPrice: 15000 });
    });
  });

  describe('rechazos', () => {
    it('responde 404 QUOTATION_ITEM_NOT_FOUND si el ítem no existe y no cambia nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotingDb();

      const res = await api.delete(`/quotations/${quote.id}/items/999999`);

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_ITEM_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 QUOTATION_ITEM_NOT_FOUND con el id de un componente y no elimina nada', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      const { shaft } = await createAssembly({
        quoteId: quote.id,
        factoryId: factory.id,
        userId: api.userId,
        refs,
      });
      const before = await snapshotQuotingDb();

      const res = await api.delete(`/quotations/${quote.id}/items/${shaft.id}`);

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_ITEM_NOT_FOUND');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 409 QUOTATION_NOT_DRAFT si la cotización no es un borrador y no cambia nada', async () => {
      const { factory, quote } = await createQuotationContext(api.userId, { status: 'QUOTED' });
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-450' });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
      const before = await snapshotQuotingDb();

      const res = await api.delete(`/quotations/${quote.id}/items/${item.id}`);

      expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_DRAFT');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
