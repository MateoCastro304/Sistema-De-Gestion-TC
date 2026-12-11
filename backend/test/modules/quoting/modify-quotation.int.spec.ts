import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { expectQuotationShape } from '../../shared/contract/quotation';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';
import { snapshotQuotationState } from '../../shared/factories/quote-request.factory';

describe('PATCH /quotations/:quotationId', () => {
  let app: INestApplication;
  let api: Api;

  beforeAll(async () => {
    app = await startTestApp();
    api = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
  });

  describe('modificación', () => {
    it('actualiza dólar, plazo y observaciones sin cambiar el número ni crear otra cotización', async () => {
      const { quote, quoteRequest } = await createQuotationContext(api.userId);

      const res = await api
        .patch(`/quotations/${quote.id}`)
        .send({ exchangeRate: 1100.5, validityDays: 10, notes: 'Nueva observación' });

      const body = expectData(res, 200);
      expectQuotationShape(body);
      expect(body).toMatchObject({
        id: quote.id,
        code: `COT-${quoteRequest.number}-1`,
        sequence: 1,
        status: 'DRAFT',
        currency: 'ARS',
        exchangeRate: 1100.5,
        validityDays: 10,
        notes: 'Nueva observación',
      });
      expect(await getPrisma().quote.count()).toBe(1);
      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect(Number(stored.exchangeRate)).toBe(1100.5);
      expect(stored).toMatchObject({
        validityDays: 10,
        notes: 'Nueva observación',
        sequence: 1,
        currency: 'ARS',
        responsibleUserId: api.userId,
      });
    });

    it('permite que otro EC modifique un borrador que creó un compañero', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const other = await signInAs(app, 'EC');

      const res = await other.patch(`/quotations/${quote.id}`).send({ notes: 'Cambiada por otro EC' });

      const body = expectData(res, 200);
      expect(body.notes).toBe('Cambiada por otro EC');
      expect(body.responsible.id).toBe(api.userId);
      const stored = await getPrisma().quote.findUniqueOrThrow({ where: { id: quote.id } });
      expect(stored.notes).toBe('Cambiada por otro EC');
      expect(stored.responsibleUserId).toBe(api.userId);
    });
  });

  describe('rechazos', () => {
    const exchangeRateMessage = 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)';
    const validityMessage = 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0';

    it('responde 400 si llega currency y no cambia nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.patch(`/quotations/${quote.id}`).send({ currency: 'USD' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'currency', message: 'La moneda no se puede modificar' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('responde 400 con el cuerpo vacío y no cambia nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.patch(`/quotations/${quote.id}`).send({});

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        {
          field: 'body',
          message: 'Enviá al menos un dato para modificar: el valor del dólar, el plazo de validez o las notas',
        },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it.each([
      ['valor del dólar 0', { exchangeRate: 0 }, { field: 'exchangeRate', message: exchangeRateMessage }],
      [
        'valor del dólar con tres decimales',
        { exchangeRate: 1.234 },
        { field: 'exchangeRate', message: exchangeRateMessage },
      ],
      ['plazo 0', { validityDays: 0 }, { field: 'validityDays', message: validityMessage }],
      ['plazo no entero', { validityDays: 2.5 }, { field: 'validityDays', message: validityMessage }],
    ])('responde 400 con las mismas restricciones que la creación: %s', async (_name, body, detail) => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.patch(`/quotations/${quote.id}`).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
      expect(await snapshotQuotationState()).toEqual(before);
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
    ])('responde 400 si %s y no cambia nada', async (_name, body, detail) => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.patch(`/quotations/${quote.id}`).send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail]);
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });
});
