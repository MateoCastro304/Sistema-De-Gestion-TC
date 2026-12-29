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
    it('responde 400 si llega currency y no cambia nada', async () => {
      const { quote } = await createQuotationContext(api.userId);
      const before = await snapshotQuotationState();

      const res = await api.patch(`/quotations/${quote.id}`).send({ currency: 'USD' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'currency', message: 'La moneda no se puede modificar' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });
  });
});
