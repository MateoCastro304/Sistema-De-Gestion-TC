import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import {
  aQuotationBody,
  createQuote,
  createQuoteRequest,
  snapshotQuotationState,
} from '../../shared/factories/quote-request.factory';

describe('POST /quotations', () => {
  let app: INestApplication;
  let api: Api;

  beforeAll(async () => {
    app = await startTestApp([CLOCK_OVERRIDE]);
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
  });

  describe('creación', () => {
    it('crea el borrador COT-n-1 con el usuario de la sesión como responsable y pasa la solicitud a IN_QUOTATION', async () => {
      const assignee = await signInAs(app, 'EC');
      const { factory, manager, quoteRequest } = await createQuoteRequest({
        userId: assignee.userId,
        assignedUserId: assignee.userId,
      });

      const res = await api.post('/quotations').send(aQuotationBody(quoteRequest.id));

      const body = expectData(res, 201);
      expectQuotationShape(body);
      expect(body).toMatchObject({
        code: `COT-${quoteRequest.number}-1`,
        sequence: 1,
        status: 'DRAFT',
        currency: 'ARS',
        exchangeRate: 1050,
        validityDays: 7,
        notes: 'Entrega en planta',
        quotedAt: null,
        expiresAt: null,
        projectedExpiresAt: '2026-12-01',
        items: [],
        commercialConditions: null,
        responsible: { id: api.userId },
        request: {
          id: quoteRequest.id,
          code: `COT-${quoteRequest.number}`,
          status: 'IN_QUOTATION',
          requestDate: '2026-12-01',
          customerReference: null,
          assignee: { id: assignee.userId },
          factory: { id: String(factory.id), code: factory.code, paymentTerms: factory.paymentTerms },
          manager: { factoryId: String(factory.id), id: String(manager.id) },
        },
      });
      expect(body.totals).toEqual({
        subtotal: 0,
        generalDiscountAmount: 0,
        itemDiscountsAmount: 0,
        discountTotal: 0,
        finalPrice: 0,
        downPaymentAmount: null,
      });
      expect(new Date(body.createdAt).toISOString()).toBe(body.createdAt);

      const stored = await getPrisma().quote.findUniqueOrThrow({
        where: { id: body.id },
        include: { status: true, items: true },
      });
      expect(stored).toMatchObject({
        quoteRequestId: quoteRequest.id,
        sequence: 1,
        responsibleUserId: api.userId,
        currency: 'ARS',
        validityDays: 7,
        notes: 'Entrega en planta',
        paymentTerms: null,
        quotedAt: null,
        expiresAt: null,
      });
      expect(Number(stored.exchangeRate)).toBe(1050);
      expect(stored.status.name).toBe('DRAFT');
      expect(stored.items).toEqual([]);
      const request = await getPrisma().quoteRequest.findUniqueOrThrow({
        where: { id: quoteRequest.id },
        include: { status: true },
      });
      expect(request.status.name).toBe('IN_QUOTATION');
      expect(request.assignedUserId).toBe(assignee.userId);
      expect(request.lastQuoteSequence).toBe(1);
    });

    it('no reutiliza el número de una cotización eliminada', async () => {
      const { quoteRequest } = await createQuoteRequest({
        userId: api.userId,
        status: 'IN_QUOTATION',
        lastQuoteSequence: 2,
      });
      await createQuote({ quoteRequestId: quoteRequest.id, sequence: 1, userId: api.userId });

      const res = await api.post('/quotations').send(aQuotationBody(quoteRequest.id));

      const body = expectData(res, 201);
      expect(body.sequence).toBe(3);
      expect(body.code).toBe(`COT-${quoteRequest.number}-3`);
      const sequences = await getPrisma().quote.findMany({
        where: { quoteRequestId: quoteRequest.id },
        orderBy: { sequence: 'asc' },
        select: { sequence: true },
      });
      expect(sequences.map((q) => q.sequence)).toEqual([1, 3]);
    });

    it('asigna números distintos a dos creaciones simultáneas sobre la misma solicitud', async () => {
      const { quoteRequest } = await createQuoteRequest({ userId: api.userId });
      const other = await signInAs(app, 'EC');

      const [first, second] = await Promise.all([
        api.post('/quotations').send(aQuotationBody(quoteRequest.id)),
        other.post('/quotations').send(aQuotationBody(quoteRequest.id)),
      ]);

      const sequences = [expectData(first, 201).sequence, expectData(second, 201).sequence].sort();
      expect(sequences).toEqual([1, 2]);
      expect(await getPrisma().quote.count({ where: { quoteRequestId: quoteRequest.id } })).toBe(2);
      const request = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: quoteRequest.id } });
      expect(request.lastQuoteSequence).toBe(2);
    });

    it.each(['CONCLUDED', 'DISMISSED'] as const)(
      'responde 409 QUOTATION_REQUEST_CLOSED con la solicitud %s y no cambia nada',
      async (requestStatus) => {
        const { quoteRequest } = await createQuoteRequest({ userId: api.userId, status: requestStatus });
        const before = await snapshotQuotationState();

        const res = await api.post('/quotations').send(aQuotationBody(quoteRequest.id));

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_REQUEST_CLOSED');
        expect(res.body.details).toBeUndefined();
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );
  });

  describe('validación', () => {
    const exchangeRateMessage = 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)';
    const validityMessage = 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0';

    it.each([
      ['falta la moneda', { currency: undefined }, { field: 'currency', message: 'Elegí la moneda de la cotización' }],
      [
        'falta el valor del dólar',
        { exchangeRate: undefined },
        { field: 'exchangeRate', message: 'Ingresá el valor del dólar' },
      ],
      ['valor del dólar 0', { exchangeRate: 0 }, { field: 'exchangeRate', message: exchangeRateMessage }],
      [
        'valor del dólar con tres decimales',
        { exchangeRate: 1050.123 },
        { field: 'exchangeRate', message: exchangeRateMessage },
      ],
      [
        'falta el plazo de validez',
        { validityDays: undefined },
        { field: 'validityDays', message: 'Ingresá el plazo de validez' },
      ],
      ['plazo 0', { validityDays: 0 }, { field: 'validityDays', message: validityMessage }],
      ['plazo no entero', { validityDays: 2.5 }, { field: 'validityDays', message: validityMessage }],
    ])('responde 400 si %s, no crea la cotización y la solicitud sigue PENDING', async (_name, override, detail) => {
      const { quoteRequest } = await createQuoteRequest({ userId: api.userId });
      const before = await snapshotQuotationState();

      const res = await api.post('/quotations').send(aQuotationBody(quoteRequest.id, override));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
      expect(await snapshotQuotationState()).toEqual(before);
      expect(await getPrisma().quote.count()).toBe(0);
    });

    it.each([
      [
        'plazo mayor a 365 días',
        { validityDays: 366 },
        { field: 'validityDays', message: 'El plazo de validez no puede superar los 365 días hábiles' },
      ],
      [
        'observaciones de más de 1000 caracteres',
        { notes: 'a'.repeat(1001) },
        { field: 'notes', message: 'Las notas no pueden superar los 1000 caracteres' },
      ],
    ])('responde 400 si %s y no cambia nada', async (_name, override, detail) => {
      const { quoteRequest } = await createQuoteRequest({ userId: api.userId });
      const before = await snapshotQuotationState();

      const res = await api.post('/quotations').send(aQuotationBody(quoteRequest.id, override));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('responde 400 sobre requestId si la solicitud no existe y no cambia nada', async () => {
      await createQuoteRequest({ userId: api.userId });
      const before = await snapshotQuotationState();

      const res = await api.post('/quotations').send(aQuotationBody(999999));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'requestId', message: 'No existe una solicitud con ese identificador.' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });
});
