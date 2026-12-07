import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

describe('PATCH /quotations/:quotationId/items/:itemId', () => {
  let app: INestApplication;
  let api: Api;
  let roles: Record<string, Api>;
  let refs: ItemRefs;
  let quotationId: number;
  let itemId: number;
  let path: string;

  beforeAll(async () => {
    app = await startTestApp([FILE_STORAGE_OVERRIDE]);
    api = await signInAs(app, 'EC');
    roles = await signInEachRole(app, ['JT', 'ERP', 'ER', 'AT', 'AS']);
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    refs = await createItemRefs();
    const { factory, quote } = await createQuotationContext(api.userId);
    const part = await createPart({
      factoryId: factory.id,
      createdByUserId: api.userId,
      drawingNumber: 'P-450',
      revision: 'B',
    });
    const item = await createQuoteItem({ quoteId: quote.id, partId: part.id, refs });
    quotationId = quote.id;
    itemId = item.id;
    path = `/quotations/${quotationId}/items/${itemId}`;
  });

  /** Envía el cambio, espera 400 `VALIDATION_ERROR` y comprueba que la base no cambió. */
  async function expectRejected(body: object, details?: Array<{ field: string; message: unknown }>) {
    const before = await snapshotQuotingDb();

    const res = await api.patch(path).send(body);

    expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', details);
    expect(await snapshotQuotingDb()).toEqual(before);
  }

  describe('cambios no admitidos', () => {
    it.each([
      ['type', { type: 'SINGLE_PART' }],
      ['part', { part: { mode: 'EXISTING', partId: 1 } }],
    ])('rechaza modificar %s e informa ese campo', async (field, body) => {
      await expectRejected(body, [{ field, message: 'El tipo de ítem y la pieza no se modifican' }]);
    });

    it('rechaza un cuerpo vacío', async () => {
      await expectRejected({});
    });

    it('rechaza quitar el material con null', async () => {
      await expectRejected({ material: null }, [{ field: 'material', message: expect.any(String) }]);
    });

    it('no aplica nada si un cambio es válido y otro no lo es', async () => {
      await expectRejected({ description: 'Descripción nueva', quantity: 0 }, [
        { field: 'quantity', message: 'La cantidad tiene que ser un número entero mayor a 0' },
      ]);
    });
  });

  describe('ruta y permisos', () => {
    it.each([
      ['quotationId', (id: number) => `/quotations/abc/items/${id}`],
      ['itemId', () => `/quotations/${quotationId}/items/abc`],
    ])('responde 400 con %s que no es un entero', async (_name, build) => {
      const before = await snapshotQuotingDb();

      const res = await api.patch(build(itemId)).send({ description: 'Nueva' });

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 401 sin token', async () => {
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer()).patch(path).send({ description: 'Nueva' });

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([['JT'], ['ERP'], ['ER'], ['AT'], ['AS']])('responde 403 con la sesión de %s', async (role) => {
      const before = await snapshotQuotingDb();

      const res = await roles[role].patch(path).send({ description: 'Nueva' });

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
