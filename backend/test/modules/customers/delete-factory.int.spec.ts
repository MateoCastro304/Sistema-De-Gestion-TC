import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { expectError, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import {
  FINAL_QUOTATION_STATUSES,
  NON_FINAL_QUOTATION_STATUSES,
  createQuotation,
} from '../../shared/factories/quotation.factory';
import { clearCustomersTables, snapshotCustomersDb } from '../../shared/factories/customers-db';

const CASCADE_REASON = 'FACTORY_DEACTIVATED';

describe('DELETE /factories/:id', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;

  beforeAll(async () => {
    app = await startTestApp();
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ['EC', ...ROLES_WITHOUT_ACCESS]);
  });

  afterAll(async () => {
    await clearCustomersTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearCustomersTables();
  });

  describe('baja', () => {
    it.each([
      ['con motivo', { reason: 'Dejó de operar' }, 'Dejó de operar'],
      ['sin cuerpo', undefined, null],
      ['con cuerpo vacío', {}, null],
    ])('da de baja la fábrica %s y registra fecha y responsable', async (_name, body, expectedReason) => {
      const factory = await createFactory();
      const startedAt = new Date();

      const req = api.delete(`/factories/${factory.id}`);
      const res = body === undefined ? await req : await req.send(body);

      expectNoContent(res);
      const saved = await getPrisma().factory.findUnique({ where: { id: factory.id } });
      expect(saved).not.toBeNull(); // baja lógica: el registro se conserva
      expect(saved).toMatchObject({
        isActive: false,
        deactivationReason: expectedReason,
        deactivatedByUserId: api.userId,
      });
      expect(saved?.deactivatedAt?.getTime()).toBeGreaterThanOrEqual(startedAt.getTime() - 1000);
      const read = await api.get(`/factories/${factory.id}`);
      expect(read.body.active).toBe(false);
    });

    it('da de baja en la misma transacción a los encargados activos, con motivo fijo y la misma fecha', async () => {
      const factory = await createFactory();
      const laura = await createManager({ factoryId: factory.id, name: 'Laura' });
      const sofia = await createManager({ factoryId: factory.id, name: 'Sofía' });
      const previousDate = new Date('2026-10-01T12:00:00.000Z');
      const carlos = await createManager({
        factoryId: factory.id,
        name: 'Carlos',
        isActive: false,
        deactivatedAt: previousDate,
        deactivationReason: 'Se jubiló',
        deactivatedByUserId: api.userId,
      });

      const res = await api.delete(`/factories/${factory.id}`).send({ reason: 'Dejó de operar' });

      expectNoContent(res);
      const saved = await getPrisma().factory.findUniqueOrThrow({ where: { id: factory.id } });
      const find = (m: { factoryId: number; id: number }) =>
        getPrisma().customer.findUniqueOrThrow({ where: { factoryId_id: { factoryId: m.factoryId, id: m.id } } });
      for (const manager of [laura, sofia]) {
        expect(await find(manager)).toMatchObject({
          isActive: false,
          deactivatedAt: saved.deactivatedAt,
          deactivationReason: CASCADE_REASON,
          deactivatedByUserId: api.userId,
        });
      }
      expect(saved.deactivationReason).toBe('Dejó de operar');
      expect(await find(carlos)).toMatchObject({
        isActive: false,
        deactivatedAt: previousDate,
        deactivationReason: 'Se jubiló',
        deactivatedByUserId: api.userId,
      });
    });

    it('rechaza la baja de una fábrica ya dada de baja', async () => {
      const factory = await createFactory({ isActive: false });
      const before = await snapshotCustomersDb();

      const res = await api.delete(`/factories/${factory.id}`);

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_INACTIVE');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 404 si no existe', async () => {
      const res = await api.delete('/factories/999999');

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
    });

    it.each(['EC', ...ROLES_WITHOUT_ACCESS, 'sin sesión'])(
      'responde 403 o 401 con la sesión de %s y no cambia nada',
      async (who) => {
        const factory = await createFactory();
        await createManager({ factoryId: factory.id });
        const before = await snapshotCustomersDb();

        if (who === 'sin sesión') {
          const res = await request(app.getHttpServer()).delete(`/factories/${factory.id}`);
          expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
        } else {
          const res = await others[who].delete(`/factories/${factory.id}`);
          expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
        }
        expect(await snapshotCustomersDb()).toEqual(before);
      },
    );
  });

  describe('cotizaciones', () => {
    it.each(NON_FINAL_QUOTATION_STATUSES)(
      'rechaza la baja con una cotización en %s y deja intactos a la fábrica y a los encargados',
      async (status) => {
        const factory = await createFactory();
        const manager = await createManager({ factoryId: factory.id });
        const { quote } = await createQuotation({ manager, userId: api.userId, status });
        const before = await snapshotCustomersDb();

        const res = await api.delete(`/factories/${factory.id}`);

        expectError(res, 409, 'Conflict');
        expect(res.body.code).toBe('FACTORY_HAS_ACTIVE_QUOTATIONS');
        expect(res.body.blockingQuotations.map((q: { id: unknown }) => String(q.id))).toEqual([String(quote.id)]);
        expect(await snapshotCustomersDb()).toEqual(before);
        expect(
          (await getPrisma().customer.findMany({ where: { factoryId: factory.id } })).every((m) => m.isActive),
        ).toBe(true);
      },
    );

    it('cuenta y lista solo las cotizaciones no finales', async () => {
      const factory = await createFactory();
      const manager = await createManager({ factoryId: factory.id });
      const draft = await createQuotation({ manager, userId: api.userId, status: 'DRAFT' });
      const quoted = await createQuotation({ manager, userId: api.userId, status: 'QUOTED' });
      await createQuotation({ manager, userId: api.userId, status: 'EXPIRED' });
      await createQuotation({ manager, userId: api.userId, status: 'AWARDED' });

      const res = await api.delete(`/factories/${factory.id}`);

      expectError(res, 409, 'Conflict');
      expect(res.body.code).toBe('FACTORY_HAS_ACTIVE_QUOTATIONS');
      expect(res.body.blockingQuotations.map((q: { id: unknown }) => String(q.id)).sort()).toEqual(
        [String(draft.quote.id), String(quoted.quote.id)].sort(),
      );
    });

    it.each(FINAL_QUOTATION_STATUSES)('no bloquea la baja una cotización en %s', async (status) => {
      const factory = await createFactory();
      const manager = await createManager({ factoryId: factory.id });
      await createQuotation({ manager, userId: api.userId, status });

      const res = await api.delete(`/factories/${factory.id}`);

      expectNoContent(res);
      expect((await getPrisma().factory.findUniqueOrThrow({ where: { id: factory.id } })).isActive).toBe(false);
    });

    it('no bloquea la baja una cotización no final de otra fábrica', async () => {
      const factory = await createFactory();
      const other = await createFactory();
      const otherManager = await createManager({ factoryId: other.id });
      await createQuotation({ manager: otherManager, userId: api.userId, status: 'QUOTED' });

      const res = await api.delete(`/factories/${factory.id}`);

      expectNoContent(res);
      expect((await getPrisma().factory.findUniqueOrThrow({ where: { id: other.id } })).isActive).toBe(true);
    });
  });

  describe('rutas retiradas', () => {
    it('PATCH /factories/:id/deactivate ya no existe y no da de baja nada', async () => {
      const factory = await createFactory();
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${factory.id}/deactivate`);

      expect(res.status).toBe(404);
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });
});
