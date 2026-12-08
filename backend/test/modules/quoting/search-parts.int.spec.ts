import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';

describe('GET /factories/:factoryId/parts', () => {
  let app: INestApplication;
  let api: Api;
  let jt: Api;
  let refs: ItemRefs;
  let factoryId: number;
  let managerId: number;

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
    const context = await createQuotationContext(api.userId, { factoryCode: 'OXY' });
    factoryId = context.factory.id;
    managerId = context.manager.id;
  });

  const partIn = (overrides: Partial<Parameters<typeof createPart>[0]> = {}) =>
    createPart({ factoryId, createdByUserId: api.userId, ...overrides });

  describe('búsqueda por plano', () => {
    it('devuelve la pieza exacta y las otras revisiones del plano, con la forma exacta', async () => {
      const exact = await partIn({ drawingNumber: 'P-450', revision: 'B', name: 'Brida ciega' });
      const other = await partIn({ drawingNumber: 'P-450', revision: 'A', name: 'Brida ciega vieja' });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['exactMatches', 'otherVersions']);
      expect(body.exactMatches).toEqual([
        {
          id: exact.id,
          drawingNumber: 'P-450',
          revision: 'B',
          variant: null,
          internalCode: null,
          name: 'Brida ciega',
          issuedQuotationCount: 0,
        },
      ]);
      expect(body.otherVersions).toEqual([
        {
          id: other.id,
          drawingNumber: 'P-450',
          revision: 'A',
          variant: null,
          internalCode: null,
          name: 'Brida ciega vieja',
          issuedQuotationCount: 0,
        },
      ]);
    });

    it('cuenta las cotizaciones emitidas con la pieza y no las del borrador', async () => {
      const part = await partIn({ drawingNumber: 'P-450', revision: 'B' });
      const issued = await createQuotationContext(api.userId, { status: 'QUOTED', existing: { factoryId, managerId } });
      const draft = await createQuotationContext(api.userId, { existing: { factoryId, managerId } });
      await createQuoteItem({ quoteId: issued.quote.id, partId: part.id, refs });
      await createQuoteItem({ quoteId: draft.quote.id, partId: part.id, refs });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      const body = expectData(res, 200);
      expect(body.exactMatches.map((p: { id: number }) => p.id)).toEqual([part.id]);
      expect(body.exactMatches[0].issuedQuotationCount).toBe(1);
    });
  });

  describe('GET /factories/:factoryId/parts/without-drawing', () => {
    it('lista las piezas sin plano por código interno y propone el siguiente código', async () => {
      const second = await partIn({ internalSequence: 2, factoryCode: 'OXY', name: 'Tapa de inspección' });
      const first = await partIn({ internalSequence: 1, factoryCode: 'OXY', name: 'Buje de bronce' });
      await partIn({ drawingNumber: 'P-450', revision: 'B', name: 'Con plano' });

      const res = await api.get(`/factories/${factoryId}/parts/without-drawing`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['items', 'nextInternalCode']);
      expect(body.items).toEqual([
        {
          id: first.id,
          drawingNumber: null,
          revision: null,
          variant: null,
          internalCode: 'OXY-0001',
          name: 'Buje de bronce',
          issuedQuotationCount: 0,
        },
        {
          id: second.id,
          drawingNumber: null,
          revision: null,
          variant: null,
          internalCode: 'OXY-0002',
          name: 'Tapa de inspección',
          issuedQuotationCount: 0,
        },
      ]);
      expect(body.nextInternalCode).toBe('OXY-0003');
    });
  });

  describe('rechazos', () => {
    it('responde 400 si falta drawingNumber', async () => {
      const res = await api.get(`/factories/${factoryId}/parts`);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'drawingNumber', message: expect.any(String) },
      ]);
    });

    it('responde 404 FACTORY_NOT_FOUND si la fábrica no existe', async () => {
      const res = await api.get('/factories/999999/parts').query({ drawingNumber: 'P-450' });

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
    });

    it('responde 403 con la sesión de un rol sin permiso', async () => {
      const res = await jt.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450' });

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
    });
  });
});
