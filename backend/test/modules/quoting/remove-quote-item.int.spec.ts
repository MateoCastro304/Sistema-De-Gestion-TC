import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('DELETE /quotations/:quotationId/items/:itemId', () => {
  let app: INestApplication;
  let api: Api;
  let roles: Record<string, Api>;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
    roles = await signInEachRole(app, ['JT', 'ERP', 'ER', 'AT', 'AS']);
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

    it.each([['otro ítem de la misma cotización'], ['un ítem de otra cotización']])(
      'conserva la pieza si figura en %s',
      async (where) => {
        const first = await createQuotationContext(api.userId);
        const part = await createPart({
          factoryId: first.factory.id,
          createdByUserId: api.userId,
          drawingNumber: 'P-450',
          revision: 'B',
        });
        const removed = await createQuoteItem({ quoteId: first.quote.id, partId: part.id, refs });
        const other =
          where === 'otro ítem de la misma cotización'
            ? first
            : await createQuotationContext(api.userId, {
                existing: { factoryId: first.factory.id, managerId: first.manager.id },
              });
        const kept = await createQuoteItem({ quoteId: other.quote.id, partId: part.id, refs });

        const res = await api.delete(`/quotations/${first.quote.id}/items/${removed.id}`);

        expectNoContent(res);
        expect(await getPrisma().quoteItem.count({ where: { id: removed.id } })).toBe(0);
        expect(await getPrisma().quoteItem.count({ where: { id: kept.id } })).toBe(1);
        expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(1);
      },
    );

    it('renumera los demás ítems, recalcula los totales y conserva las condiciones comerciales', async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-1' });
      const otherPart = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-2' });
      const thirdPart = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-3' });
      const first = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
      const second = await createQuoteItem({ quoteId: quote.id, partId: otherPart.id, refs });
      const third = await createQuoteItem({ quoteId: quote.id, partId: thirdPart.id, refs });
      await getPrisma().quote.update({
        where: { id: quote.id },
        data: { paymentTerms: 'Cheque a 60 días', downPaymentPercentage: 30 },
      });

      const res = await api.delete(`/quotations/${quote.id}/items/${second.id}`);

      expectNoContent(res);
      const quotation = expectData(await api.get(`/quotations/${quote.id}`), 200);
      expect(quotation.items.map((i: { id: number; position: number }) => [i.id, i.position])).toEqual([
        [first.id, 1],
        [third.id, 2],
      ]);
      expect(quotation.totals).toMatchObject({ subtotal: 30000, finalPrice: 30000 });
      expect(quotation.commercialConditions).toMatchObject({
        paymentTerms: 'Cheque a 60 días',
        downPaymentPercentage: 30,
      });
    });
  });

  describe('ruta y permisos', () => {
    let path: string;

    beforeEach(async () => {
      const { factory, quote } = await createQuotationContext(api.userId);
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-450' });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
      path = `/quotations/${quote.id}/items/${item.id}`;
    });

    it.each([
      ['quotationId', '/quotations/abc/items/1'],
      ['itemId', '/quotations/1/items/abc'],
    ])('responde 400 con %s que no es un entero', async (_name, url) => {
      const before = await snapshotQuotingDb();

      const res = await api.delete(url);

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 401 sin token', async () => {
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer()).delete(path);

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([['JT'], ['ERP'], ['ER'], ['AT'], ['AS']])('responde 403 con la sesión de %s', async (role) => {
      const before = await snapshotQuotingDb();

      const res = await roles[role].delete(path);

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
