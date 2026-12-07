import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext } from '../../shared/factories/quoting-db';

const PART_KEYS = ['drawingNumber', 'id', 'internalCode', 'issuedQuotationCount', 'name', 'revision', 'variant'];

describe('GET /factories/:factoryId/parts', () => {
  let app: INestApplication;
  let api: Api;
  let roles: Record<string, Api>;
  let refs: ItemRefs;
  let factoryId: number;
  let managerId: number;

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
    const context = await createQuotationContext(api.userId, { factoryCode: 'OXY' });
    factoryId = context.factory.id;
    managerId = context.manager.id;
  });

  const partIn = (id: number, overrides: Partial<Parameters<typeof createPart>[0]> = {}) =>
    createPart({ factoryId: id, createdByUserId: api.userId, ...overrides });

  describe('búsqueda por plano', () => {
    it.each([['p450'], ['P 450'], ['P-450 ']])('reconoce la misma pieza al buscar %p', async (drawingNumber) => {
      const part = await partIn(factoryId, { drawingNumber: 'P-450', revision: 'B', name: 'Brida ciega' });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber, revision: 'B' });

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['exactMatches', 'otherVersions']);
      expect(body.exactMatches).toEqual([
        {
          id: part.id,
          drawingNumber: 'P-450',
          revision: 'B',
          variant: null,
          internalCode: null,
          name: 'Brida ciega',
          issuedQuotationCount: 0,
        },
      ]);
      expect(body.otherVersions).toEqual([]);
    });

    it('lista en otherVersions las revisiones existentes cuando no hay la pedida', async () => {
      const part = await partIn(factoryId, { drawingNumber: 'P-450', revision: 'A', name: 'Brida ciega' });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      const body = expectData(res, 200);
      expect(body.exactMatches).toEqual([]);
      expect(body.otherVersions).toHaveLength(1);
      expect(Object.keys(body.otherVersions[0]).sort()).toEqual(PART_KEYS);
      expect(body.otherVersions[0].id).toBe(part.id);
      expect(body.otherVersions[0].revision).toBe('A');
    });

    it('devuelve las dos listas vacías si el plano no existe', async () => {
      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'NO-EXISTE', revision: 'A' });

      expect(expectData(res, 200)).toEqual({ exactMatches: [], otherVersions: [] });
    });

    it('no ofrece una pieza de otra fábrica', async () => {
      const other = await createQuotationContext(api.userId);
      await partIn(other.factory.id, { drawingNumber: 'P-450', revision: 'B' });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      expect(expectData(res, 200)).toEqual({ exactMatches: [], otherVersions: [] });
    });

    it('busca la pieza sin revisión cuando no llega revision o llega vacío', async () => {
      const part = await partIn(factoryId, { drawingNumber: 'P-450', revision: null, name: 'Brida sin revisión' });
      await partIn(factoryId, { drawingNumber: 'P-450', revision: 'A' });

      const withoutParam = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450' });
      const emptyParam = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: '' });

      for (const res of [withoutParam, emptyParam]) {
        const body = expectData(res, 200);
        expect(body.exactMatches.map((p: { id: number; revision: string | null }) => [p.id, p.revision])).toEqual([
          [part.id, null],
        ]);
      }
    });
  });

  describe('cotizaciones emitidas', () => {
    it('cuenta las cotizaciones emitidas con algún ítem de la pieza', async () => {
      const part = await partIn(factoryId, { drawingNumber: 'P-450', revision: 'B', name: 'Brida ciega' });
      for (let i = 0; i < 2; i++) {
        const issued = await createQuotationContext(api.userId, {
          status: 'QUOTED',
          existing: { factoryId, managerId },
        });
        await createQuoteItem({ quoteId: issued.quote.id, partId: part.id, refs });
      }

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      const body = expectData(res, 200);
      expect(body.exactMatches).toHaveLength(1);
      expect(body.exactMatches[0]).toMatchObject({ id: part.id, name: 'Brida ciega', issuedQuotationCount: 2 });
    });

    it('no cuenta las cotizaciones en borrador', async () => {
      const part = await partIn(factoryId, { drawingNumber: 'P-450', revision: 'B' });
      const draft = await createQuotationContext(api.userId, { existing: { factoryId, managerId } });
      await createQuoteItem({ quoteId: draft.quote.id, partId: part.id, refs });

      const res = await api.get(`/factories/${factoryId}/parts`).query({ drawingNumber: 'P-450', revision: 'B' });

      const body = expectData(res, 200);
      expect(body.exactMatches).toHaveLength(1);
      expect(body.exactMatches[0].issuedQuotationCount).toBe(0);
    });
  });

  describe('validación y permisos', () => {
    it.each([
      ['sin drawingNumber', {}, 'drawingNumber'],
      ['con drawingNumber de más de 60 caracteres', { drawingNumber: 'x'.repeat(61) }, 'drawingNumber'],
      ['con revision de más de 20 caracteres', { drawingNumber: 'P-450', revision: 'x'.repeat(21) }, 'revision'],
    ])('responde 400 %s', async (_name, query, field) => {
      const res = await api.get(`/factories/${factoryId}/parts`).query(query);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field, message: expect.any(String) }]);
    });

    it.each([
      ['factoryId que no es un entero', 400],
      ['fábrica inexistente', 404],
      ['sin token', 401],
      ['sesión JT', 403],
      ['sesión ERP', 403],
      ['sesión ER', 403],
      ['sesión AT', 403],
      ['sesión AS', 403],
    ])('responde con %s', async (who, status) => {
      const query = { drawingNumber: 'P-450' };
      const url = `/factories/${who === 'factoryId que no es un entero' ? 'abc' : who === 'fábrica inexistente' ? 999999 : factoryId}/parts`;
      const res =
        who === 'sin token'
          ? await request(app.getHttpServer()).get(url).query(query)
          : who.startsWith('sesión')
            ? await roles[who.split(' ')[1]].get(url).query(query)
            : await api.get(url).query(query);

      const expected = (
        {
          400: ['Bad Request', 'INVALID_PATH_PARAMETER'],
          404: ['Not Found', 'FACTORY_NOT_FOUND'],
          401: ['Unauthorized', 'UNAUTHENTICATED'],
          403: ['Forbidden', 'FORBIDDEN'],
        } as Record<number, [string, string]>
      )[status];
      expectErrorCode(res, status, expected[0], expected[1]);
    });
  });

  describe('GET /factories/:factoryId/parts/without-drawing', () => {
    it('lista las piezas sin plano por código interno y propone el siguiente código', async () => {
      const second = await partIn(factoryId, { internalSequence: 2, factoryCode: 'OXY', name: 'Tapa de inspección' });
      const first = await partIn(factoryId, { internalSequence: 1, factoryCode: 'OXY', name: 'Buje de bronce' });
      await partIn(factoryId, { drawingNumber: 'P-450', revision: 'B', name: 'Con plano' });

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
});
