import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createPart } from '../../shared/factories/part.factory';
import { storedRequestChanges } from '../../shared/factories/quotation-history.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { createQuote, createQuoteRequest } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';

describe('DELETE /quotations/:quotationId', () => {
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
    it('elimina la única cotización con sus ítems y vínculos, conserva los archivos y devuelve la solicitud a PENDING', async () => {
      const { factory, quoteRequest } = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 1,
      });
      const quote = await createQuote({ quoteRequestId: quoteRequest.id, sequence: 1, userId: api.userId });
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-16' });
      const file = await createFile({
        quoteRequestId: quoteRequest.id,
        uploadedByUserId: api.userId,
        partId: part.id,
      });
      const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs, fileIds: [file.id] });

      const res = await api.delete(`/quotations/${quote.id}`);

      expectNoContent(res);
      expectErrorCode(await api.get(`/quotations/${quote.id}`), 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(await getPrisma().quote.count({ where: { id: quote.id } })).toBe(0);
      expect(await getPrisma().quoteItem.count({ where: { id: item.id } })).toBe(0);
      expect(await getPrisma().quotedItemFile.count({ where: { fileId: file.id } })).toBe(0);
      expect(await getPrisma().file.count({ where: { id: file.id } })).toBe(1);
      const request = await getPrisma().quoteRequest.findUniqueOrThrow({
        where: { id: quoteRequest.id },
        include: { status: true },
      });
      expect(request.status.name).toBe('PENDING');
      expect(request.lastQuoteSequence).toBe(1);
    });

    it('elimina las piezas que solo figuraban en la cotización y conserva las compartidas', async () => {
      const { factory, manager, quoteRequest } = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 1,
      });
      const quote = await createQuote({ quoteRequestId: quoteRequest.id, sequence: 1, userId: api.userId });
      const own = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-OWN' });
      const shared = await createPart({
        factoryId: factory.id,
        createdByUserId: api.userId,
        drawingNumber: 'P-SHARED',
      });
      await createQuoteItem({ quoteId: quote.id, partId: own.id, refs });
      await createQuoteItem({ quoteId: quote.id, partId: shared.id, refs });
      const otherRequest = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 1,
        existing: { factoryId: factory.id, managerId: manager.id },
      });
      const otherQuote = await createQuote({
        quoteRequestId: otherRequest.quoteRequest.id,
        sequence: 1,
        userId: api.userId,
      });
      const keptItem = await createQuoteItem({ quoteId: otherQuote.id, partId: shared.id, refs });

      const res = await api.delete(`/quotations/${quote.id}`);

      expectNoContent(res);
      expect(await getPrisma().part.count({ where: { id: own.id } })).toBe(0);
      expect(await getPrisma().part.count({ where: { id: shared.id } })).toBe(1);
      expect(await getPrisma().quoteItem.count({ where: { id: keptItem.id } })).toBe(1);
      expect(await getPrisma().quote.count({ where: { id: otherQuote.id } })).toBe(1);
    });

    it('permite que otro EC elimine un borrador que creó un compañero', async () => {
      const { quoteRequest } = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 1,
      });
      const quote = await createQuote({ quoteRequestId: quoteRequest.id, sequence: 1, userId: api.userId });
      const other = await signInAs(app, 'EC');

      const res = await other.delete(`/quotations/${quote.id}`);

      expectNoContent(res);
      expect(await getPrisma().quote.count({ where: { id: quote.id } })).toBe(0);
      expect(await storedRequestChanges(quoteRequest.id)).toEqual([
        { from: 'IN_QUOTATION', to: 'PENDING', changedByUserId: other.userId, reason: null },
      ]);
    });

    it('concreta la solicitud, como cambio del sistema, si las que quedan están cerradas y alguna adjudicada', async () => {
      const { quoteRequest } = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 3,
      });
      const base = { quoteRequestId: quoteRequest.id, userId: api.userId };
      await createQuote({ ...base, sequence: 1, status: 'AWARDED' });
      await createQuote({ ...base, sequence: 2, status: 'EXPIRED', expiresAt: '2026-12-05' });
      const draft = await createQuote({ ...base, sequence: 3 });

      const res = await api.delete(`/quotations/${draft.id}`);

      expectNoContent(res);
      const request = await getPrisma().quoteRequest.findUniqueOrThrow({
        where: { id: quoteRequest.id },
        include: { status: true },
      });
      expect(request.status.name).toBe('CONCLUDED');
      expect(await storedRequestChanges(quoteRequest.id)).toEqual([
        { from: 'IN_QUOTATION', to: 'CONCLUDED', changedByUserId: null, reason: null },
      ]);
    });
  });
});
