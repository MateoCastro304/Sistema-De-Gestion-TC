import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectErrorCode } from '../../shared/contract/errors';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { aQuoteItemBody, createItemRefs, ItemRefs, withBodyPath } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('POST /quotations/:quotationId/items (cableado de validación)', () => {
  let app: INestApplication;
  let api: Api;
  let refs: ItemRefs;
  let quotationId: number;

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
});
