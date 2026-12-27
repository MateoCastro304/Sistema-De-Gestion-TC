import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { createItemRefs, createQuoteItem } from '../../shared/factories/quote-item.factory';
import { snapshotQuotationState } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';

type Method = 'post' | 'patch' | 'delete';
type Id = number | string;

/** Los endpoints de escritura. Cada `url` usa solo los identificadores que lleva su ruta. */
type Endpoint = [name: string, method: Method, url: (quotationId: Id, itemId?: Id) => string];

const WRITE_ENDPOINTS: Endpoint[] = [
  ['PATCH /quotations/:quotationId', 'patch', (id) => `/quotations/${id}`],
  ['DELETE /quotations/:quotationId', 'delete', (id) => `/quotations/${id}`],
  ['POST /quotations/:quotationId/issue', 'post', (id) => `/quotations/${id}/issue`],
];

const itemUrl: Endpoint[2] = (id, itemId) => `/quotations/${id}/items/${String(itemId)}`;

/** Modificación y baja de un ítem. El alta del ítem tiene estos casos en sus propias suites. */
const ITEM_ENDPOINTS: Endpoint[] = [
  ['PATCH /quotations/:quotationId/items/:itemId', 'patch', itemUrl],
  ['DELETE /quotations/:quotationId/items/:itemId', 'delete', itemUrl],
];

const PATH_ENDPOINTS: Endpoint[] = [...WRITE_ENDPOINTS, ...ITEM_ENDPOINTS];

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

  /** El cuerpo válido de cada `PATCH`; los demás pedidos no llevan cuerpo. */
  const patchBody = (method: Method, url: string) =>
    method !== 'patch' ? undefined : url.includes('/items/') ? { description: 'Nueva' } : { notes: 'x' };

  /** Una cotización en borrador con un ítem. */
  async function createTarget() {
    const context = await createQuotationContext(api.userId);
    const refs = await createItemRefs();
    const part = await createPart({ factoryId: context.factory.id, createdByUserId: api.userId, drawingNumber: 'P-1' });
    const item = await createQuoteItem({ quoteId: context.quote.id, partId: part.id, refs });
    return { ...context, item };
  }

  describe('identificadores de la ruta', () => {
    it.each(PATH_ENDPOINTS)(
      '%s: responde 400 INVALID_PATH_PARAMETER si quotationId no es entero',
      async (_name, method, url) => {
        const { item } = await createTarget();
        const before = await snapshotQuotationState();
        const target = url('abc', item.id);

        const res = await send(method, target, patchBody(method, target));

        expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
          { field: 'quotationId', message: 'Debe ser un número entero válido.' },
        ]);
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );

    it.each(ITEM_ENDPOINTS)(
      '%s: responde 400 INVALID_PATH_PARAMETER si itemId no es entero',
      async (_name, method, url) => {
        const { quote } = await createTarget();
        const before = await snapshotQuotationState();
        const target = url(quote.id, 'abc');

        const res = await send(method, target, patchBody(method, target));

        expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
          { field: 'itemId', message: 'Debe ser un número entero válido.' },
        ]);
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );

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
