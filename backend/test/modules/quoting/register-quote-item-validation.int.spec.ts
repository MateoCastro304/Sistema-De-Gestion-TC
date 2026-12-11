import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectErrorCode } from '../../shared/contract/errors';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { aQuoteItemBody, createItemRefs, ItemRefs, withBodyPath } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('POST /quotations/:quotationId/items (cableado de validación y permisos)', () => {
  let app: INestApplication;
  let api: Api;
  let jt: Api;
  let refs: ItemRefs;
  let quotationId: number;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
    jt = await signInAs(app, 'JT');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
    quotationId = (await createQuotationContext(api.userId)).quote.id;
  });

  it('responde 400 con la ruta anidada del campo inválido y no registra nada', async () => {
    const before = await snapshotQuotingDb();
    const body = withBodyPath(aQuoteItemBody(refs), 'painting.liters', 0);

    const res = await api.post(`/quotations/${quotationId}/items`).send(body);

    expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
      { field: 'painting.liters', message: expect.any(String) },
    ]);
    expect(await snapshotQuotingDb()).toEqual(before);
  });

  it('responde 400 INVALID_PATH_PARAMETER si el quotationId no es un entero', async () => {
    const before = await snapshotQuotingDb();

    const res = await api.post('/quotations/abc/items').send(aQuoteItemBody(refs));

    expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
    expect(await snapshotQuotingDb()).toEqual(before);
  });

  it('responde 403 con la sesión de un rol sin permiso y no registra nada', async () => {
    const before = await snapshotQuotingDb();

    const res = await jt.post(`/quotations/${quotationId}/items`).send(aQuoteItemBody(refs));

    expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
    expect(await snapshotQuotingDb()).toEqual(before);
  });
});
