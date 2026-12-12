import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectErrorCode } from '../../shared/contract/errors';
import { aQuotationBody, snapshotQuotationState } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';

type Method = 'post' | 'patch' | 'delete';

/** Los cuatro endpoints de escritura. `quotationId` solo se usa en los que lo llevan en la ruta. */
type Endpoint = [name: string, method: Method, url: (quotationId: number | string) => string];

const WRITE_ENDPOINTS: Endpoint[] = [
  ['PATCH /quotations/:quotationId', 'patch', (id) => `/quotations/${id}`],
  ['DELETE /quotations/:quotationId', 'delete', (id) => `/quotations/${id}`],
  ['POST /quotations/:quotationId/issue', 'post', (id) => `/quotations/${id}/issue`],
];

/** Los endpoints de escritura más la creación, para los casos de sesión y rol. */
const ALL_ENDPOINTS: Endpoint[] = [['POST /quotations', 'post', () => '/quotations'], ...WRITE_ENDPOINTS];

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

  /** Manda el pedido con la sesión dada o, con `as` en `null`, sin sesión. */
  function send(as: Api | null, method: Method, url: string, body?: Record<string, unknown>) {
    const call = as ? as[method](url) : request(app.getHttpServer())[method](url);
    return body ? call.send(body) : call;
  }

  describe('identificador de la cotización', () => {
    it.each(WRITE_ENDPOINTS)(
      '%s: responde 400 INVALID_PATH_PARAMETER si quotationId no es entero',
      async (_name, method, url) => {
        await createQuotationContext(api.userId);
        const before = await snapshotQuotationState();

        const res = await send(api, method, url('abc'), method === 'patch' ? { notes: 'x' } : undefined);

        expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
          { field: 'quotationId', message: 'Debe ser un número entero válido.' },
        ]);
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );

    it.each(WRITE_ENDPOINTS)(
      '%s: responde 404 QUOTATION_NOT_FOUND si la cotización no existe',
      async (_name, method, url) => {
        await createQuotationContext(api.userId);
        const before = await snapshotQuotationState();

        const res = await send(api, method, url(999999), method === 'patch' ? { notes: 'x' } : undefined);

        expectErrorCode(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );
  });

  describe('sesión y rol', () => {
    it.each(ALL_ENDPOINTS)(
      '%s: responde 401 UNAUTHENTICATED sin sesión y no cambia nada',
      async (_name, method, url) => {
        const { quote, quoteRequest } = await createQuotationContext(api.userId);
        const before = await snapshotQuotationState();
        const body =
          url(quote.id) === '/quotations'
            ? aQuotationBody(quoteRequest.id)
            : method === 'patch'
              ? { notes: 'x' }
              : undefined;

        const res = await send(null, method, url(quote.id), body);

        expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );

    const DENIED_CASES: Array<[role: string, ...endpoint: Endpoint]> = ['ERP', 'JT'].flatMap((role) =>
      ALL_ENDPOINTS.map(([name, method, url]): [string, ...Endpoint] => [role, name, method, url]),
    );

    it.each(DENIED_CASES)(
      'con el rol %s, %s: responde 403 FORBIDDEN y no cambia nada',
      async (role, _name, method, url) => {
        const denied = await signInAs(app, role);
        const { quote, quoteRequest } = await createQuotationContext(api.userId);
        const before = await snapshotQuotationState();
        const body =
          url(quote.id) === '/quotations'
            ? aQuotationBody(quoteRequest.id)
            : method === 'patch'
              ? { notes: 'x' }
              : undefined;

        const res = await send(denied, method, url(quote.id), body);

        expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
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

        const res = await send(api, method, url(quote.id), method === 'patch' ? { notes: 'x' } : undefined);

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_DRAFT');
        expect(await snapshotQuotationState()).toEqual(before);
      },
    );
  });
});
