import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createPart } from '../../shared/factories/part.factory';
import { storedQuoteChanges, storedRequestChanges } from '../../shared/factories/quotation-history.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { createQuote, createQuoteRequest, snapshotQuotationState } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';

describe('POST /quotations/:quotationId/issue', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE, CLOCK_OVERRIDE]);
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

  /** Borrador del dólar a 1050 y 7 días de plazo, con un ítem de 15.000 y, si se pide, condición de pago. */
  async function draftWith(options: { items: boolean; paymentTerms: string | null }) {
    const { factory, quoteRequest } = await createQuoteRequest({
      userId: api.userId,
      status: 'IN_QUOTATION',
      lastQuoteSequence: 1,
    });
    const quote = await createQuote({
      quoteRequestId: quoteRequest.id,
      sequence: 1,
      userId: api.userId,
      exchangeRate: 1050,
      validityDays: 7,
      paymentTerms: options.paymentTerms,
    });
    if (options.items) {
      const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-19' });
      await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
    }
    return { quote, quoteRequest };
  }

  describe('emisión', () => {
    it('emite el viernes 20/11/2026 con 7 días hábiles: QUOTED, vence el 01/12/2026 y conserva el dólar', async () => {
      const { quote, quoteRequest } = await draftWith({ items: true, paymentTerms: 'Cheque a 60 días' });

      const res = await api.post(`/quotations/${quote.id}/issue`);

      const body = expectData(res, 200);
      expectQuotationShape(body);
      expect(body).toMatchObject({
        id: quote.id,
        code: `COT-${quoteRequest.number}-1`,
        status: 'QUOTED',
        quotedAt: '2026-11-20',
        expiresAt: '2026-12-01',
        projectedExpiresAt: null,
        exchangeRate: 1050,
        validityDays: 7,
        commercialConditions: { paymentTerms: 'Cheque a 60 días' },
      });
      expect(body.items).toHaveLength(1);
      expect(body.totals).toEqual({
        subtotal: 15000,
        generalDiscountAmount: 0,
        itemDiscountsAmount: 0,
        discountTotal: 0,
        finalPrice: 15000,
        downPaymentAmount: null,
      });

      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id }, include: { status: true } });
      expect(stored.status.name).toBe('QUOTED');
      expect(stored.quotedAt?.toISOString().slice(0, 10)).toBe('2026-11-20');
      expect(stored.expiresAt?.toISOString().slice(0, 10)).toBe('2026-12-01');
      expect(Number(stored.exchangeRate)).toBe(1050);
      expect(Number(stored.finalPrice)).toBe(15000);
    });

    it('permite que otro EC emita un borrador que creó un compañero', async () => {
      const { quote, quoteRequest } = await draftWith({ items: true, paymentTerms: 'Cheque a 60 días' });
      const other = await signInAs(app, 'EC');

      const res = await other.post(`/quotations/${quote.id}/issue`);

      const body = expectData(res, 200);
      expect(body.status).toBe('QUOTED');
      expect(body.responsible.id).toBe(api.userId);
      expect(await storedQuoteChanges(quote.id)).toEqual([
        { from: 'DRAFT', to: 'QUOTED', changedByUserId: other.userId, reason: null },
      ]);
      expect(await storedRequestChanges(quoteRequest.id)).toEqual([]);
    });
  });

  describe('rechazos', () => {
    it('responde 422 QUOTATION_WITHOUT_ITEMS si no tiene ítems y sigue en DRAFT', async () => {
      const { quote } = await draftWith({ items: false, paymentTerms: 'Cheque a 60 días' });
      const before = await snapshotQuotationState();

      const res = await api.post(`/quotations/${quote.id}/issue`);

      expectErrorCode(res, 422, 'Unprocessable Content', 'QUOTATION_WITHOUT_ITEMS');
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('responde 422 PAYMENT_TERMS_REQUIRED si no tiene condición de pago y sigue en DRAFT', async () => {
      const { quote } = await draftWith({ items: true, paymentTerms: null });
      const before = await snapshotQuotationState();

      const res = await api.post(`/quotations/${quote.id}/issue`);

      expectErrorCode(res, 422, 'Unprocessable Content', 'PAYMENT_TERMS_REQUIRED');
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });
});
