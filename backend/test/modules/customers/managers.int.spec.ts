import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createFactory } from '../../shared/factories/factory.factory';
import { aManagerBody, createManager } from '../../shared/factories/manager.factory';
import { clearCustomersTables, snapshotCustomersDb } from '../../shared/factories/customers-db';

const MANAGER_KEYS = ['factoryId', 'firstName', 'id', 'isActive', 'lastName', 'mail', 'phone'];

// Contrato vigente: §3.10 (encargados).
describe('Managers', () => {
  let app: INestApplication;
  let api: Api;
  let ec: Api;

  beforeAll(async () => {
    app = await startTestApp();
    api = await signInAs(app, 'ERP');
    ec = (await signInEachRole(app, ['EC'])).EC;
  });

  afterAll(async () => {
    await clearCustomersTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearCustomersTables();
  });

  describe('POST /factories/:factoryId/managers', () => {
    it('rechaza el alta en una fábrica dada de baja y no guarda nada', async () => {
      const factory = await createFactory({ isActive: false });
      const before = await snapshotCustomersDb();

      const res = await api.post(`/factories/${factory.id}/managers`).send(aManagerBody());

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_INACTIVE');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 404 si la fábrica no existe y no guarda nada', async () => {
      const res = await api.post('/factories/999999/managers').send(aManagerBody());

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
      expect(await getPrisma().customer.count()).toBe(0);
    });
  });

  describe('GET /factories/:factoryId/managers/:id', () => {
    it('devuelve al encargado dado de baja con la fábrica, con isActive false', async () => {
      const factory = await createFactory({ isActive: false });
      const manager = await createManager({ factoryId: factory.id, isActive: false });

      const res = await api.get(`/factories/${factory.id}/managers/${manager.id}`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(MANAGER_KEYS);
      expect(body).toMatchObject({ id: String(manager.id), factoryId: String(factory.id), isActive: false });
    });
  });

  describe('PATCH /factories/:factoryId/managers/:id', () => {
    it('rechaza modificar a un encargado de una fábrica dada de baja', async () => {
      const factory = await createFactory({ isActive: false });
      const manager = await createManager({ factoryId: factory.id, isActive: false });
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${factory.id}/managers/${manager.id}`).send({ firstName: 'Otro' });

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_INACTIVE');
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });

  describe('DELETE /factories/:factoryId/managers/:id', () => {
    it('da de baja al encargado sin motivo y registra fecha y responsable', async () => {
      const manager = await createManager();
      const startedAt = new Date();

      const res = await api.delete(`/factories/${manager.factoryId}/managers/${manager.id}`);

      expectNoContent(res);
      const saved = await getPrisma().customer.findUniqueOrThrow({
        where: { factoryId_id: { factoryId: manager.factoryId, id: manager.id } },
      });
      expect(saved).toMatchObject({ isActive: false, deactivatedByUserId: api.userId });
      expect(saved.deactivatedAt?.getTime()).toBeGreaterThanOrEqual(startedAt.getTime() - 1000);
    });

    it('guarda el motivo si llega', async () => {
      const manager = await createManager();

      const res = await api
        .delete(`/factories/${manager.factoryId}/managers/${manager.id}`)
        .send({ reason: 'Renunció' });

      expectNoContent(res);
      const saved = await getPrisma().customer.findUniqueOrThrow({
        where: { factoryId_id: { factoryId: manager.factoryId, id: manager.id } },
      });
      expect(saved).toMatchObject({ isActive: false, deactivationReason: 'Renunció', deactivatedByUserId: api.userId });
    });

    it('rechaza dar de baja a un encargado ya inactivo y no cambia nada', async () => {
      const factory = await createFactory();
      const manager = await createManager({
        factoryId: factory.id,
        isActive: false,
        deactivatedAt: new Date('2026-10-01T12:00:00.000Z'),
        deactivationReason: 'FACTORY_DEACTIVATED',
      });
      const before = await snapshotCustomersDb();

      const res = await api.delete(`/factories/${factory.id}/managers/${manager.id}`);

      expectErrorCode(res, 409, 'Conflict', 'MANAGER_INACTIVE');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 404 si el encargado no existe', async () => {
      const factory = await createFactory();

      const res = await api.delete(`/factories/${factory.id}/managers/999999`);

      expectErrorCode(res, 404, 'Not Found', 'MANAGER_NOT_FOUND');
    });

    it.each(['EC', 'sin sesión'])('responde 403 o 401 con la sesión de %s y no cambia nada', async (who) => {
      const manager = await createManager();
      const before = await snapshotCustomersDb();
      const url = `/factories/${manager.factoryId}/managers/${manager.id}`;

      if (who === 'sin sesión') {
        expectErrorCode(await request(app.getHttpServer()).delete(url), 401, 'Unauthorized', 'UNAUTHENTICATED');
      } else {
        expectErrorCode(await ec.delete(url), 403, 'Forbidden', 'FORBIDDEN');
      }
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });

  describe('rutas de escritura', () => {
    it('responde 403 al EC en el alta, la modificación y la lectura por id', async () => {
      const manager = await createManager();
      const base = `/factories/${manager.factoryId}/managers`;
      const before = await snapshotCustomersDb();

      const responses = [
        await ec.post(base).send(aManagerBody()),
        await ec.patch(`${base}/${manager.id}`).send({ firstName: 'Otro' }),
        await ec.get(`${base}/${manager.id}`),
      ];

      for (const res of responses) {
        expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      }
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('ya no existe PATCH .../deactivate de encargados y no da de baja nada', async () => {
      const manager = await createManager();
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${manager.factoryId}/managers/${manager.id}/deactivate`);

      expect(res.status).toBe(404);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('ya no existe la reactivación individual de encargados', async () => {
      const factory = await createFactory();
      const manager = await createManager({ factoryId: factory.id, isActive: false });
      const before = await snapshotCustomersDb();

      const res = await api.post(`/factories/${factory.id}/managers/${manager.id}/restore`);

      expect(res.status).toBe(404);
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });
});
