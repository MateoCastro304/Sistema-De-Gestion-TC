import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem } from '../../shared/factories/quote-item.factory';
import { snapshotQuotationState } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';

type Method = 'post' | 'patch' | 'delete';

/** Los endpoints de escritura de la cotización. */
type Endpoint = [name: string, method: Method, url: (quotationId: number) => string];

const WRITE_ENDPOINTS: Endpoint[] = [
  ['PATCH /quotations/:quotationId', 'patch', (id) => `/quotations/${id}`],
  ['DELETE /quotations/:quotationId', 'delete', (id) => `/quotations/${id}`],
  ['POST /quotations/:quotationId/issue', 'post', (id) => `/quotations/${id}/issue`],
];

describe('endpoints de escritura de /quotations', () => {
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

  /** Manda el pedido con la sesión del EC, con o sin cuerpo. */
  function send(method: Method, url: string, body?: Record<string, unknown>) {
    const call = api[method](url);
    return body ? call.send(body) : call;
  }

  /** Una cotización en borrador con un ítem. */
  async function createTarget() {
    const context = await createQuotationContext(api.userId);
    const refs = await createItemRefs();
    const part = await createPart({ factoryId: context.factory.id, createdByUserId: api.userId, drawingNumber: 'P-1' });
    await createQuoteItem({ quoteId: context.quote.id, partId: part.id, refs });
    return context;
  }

  describe('identificadores de la ruta', () => {
    it('PATCH /quotations/:quotationId: responde 400 INVALID_PATH_PARAMETER si quotationId no es entero', async () => {
      await createTarget();
      const before = await snapshotQuotationState();

      const res = await send('patch', '/quotations/abc', { notes: 'x' });

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
        { field: 'quotationId', message: 'Debe ser un número entero válido.' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it('PATCH /quotations/:quotationId/items/:itemId: responde 400 INVALID_PATH_PARAMETER si itemId no es entero', async () => {
      const { quote } = await createTarget();
      const before = await snapshotQuotationState();

      const res = await send('patch', `/quotations/${quote.id}/items/abc`, { description: 'Nueva' });

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
        { field: 'itemId', message: 'Debe ser un número entero válido.' },
      ]);
      expect(await snapshotQuotationState()).toEqual(before);
    });

    it.each(WRITE_ENDPOINTS)(
      '%s: responde 404 QUOTATION_NOT_FOUND si la cotización no existe',
      async (_name, method, url) => {
        await createQuotationContext(api.userId);
        const before = await snapshotQuotationState();

        const res = await send(method, url(999999), method === 'patch' ? { notes: 'x' } : undefined);

        expectErrorCode(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );
  });

  describe('cotización emitida', () => {
    it.each(WRITE_ENDPOINTS)(
      '%s: responde 409 QUOTATION_NOT_DRAFT si está QUOTED y no cambia nada',
      async (_name, method, url) => {
        const { quote } = await createQuotationContext(api.userId, { status: 'QUOTED' });
        const before = await snapshotQuotationState();

        const res = await send(method, url(quote.id), method === 'patch' ? { notes: 'x' } : undefined);

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_DRAFT');
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );
  });
});
