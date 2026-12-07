import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { expectErrorCode } from '../../shared/contract/errors';
import { clearCustomersTables } from '../../shared/factories/customers-db';

const ITEM_KEYS = ['factory', 'factoryId', 'firstName', 'id', 'isActive', 'lastName', 'mail', 'phone'];

describe('GET /managers', () => {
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

  describe('listado', () => {
    it('lista solo los encargados activos de fábricas activas, con el resumen de la fábrica', async () => {
      const factory = await createFactory({ name: 'Activa SA', code: 'ACT' });
      const deadFactory = await createFactory({ isActive: false });
      const ana = await createManager({ factoryId: factory.id, name: 'Ana', lastName: 'Zapata' });
      await createManager({ factoryId: factory.id, name: 'Beto', lastName: 'Inactivo', isActive: false });
      await createManager({ factoryId: deadFactory.id, name: 'Carla', isActive: false });
      const bruno = await createManager({ factoryId: factory.id, name: 'Bruno', lastName: 'Alvarez' });

      const res = await api.get('/managers');

      expect(res.status).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual(['items', 'limit', 'page', 'total']);
      expect(res.body).toMatchObject({ page: 1, limit: 20, total: 2 });
      expect(res.body.items.map((m: { id: string }) => m.id)).toEqual([String(ana.id), String(bruno.id)]);
      for (const item of res.body.items) {
        expect(Object.keys(item).sort()).toEqual(ITEM_KEYS);
        expect(item.factory).toEqual({ id: String(factory.id), legalName: 'Activa SA', code: 'ACT', active: true });
      }
    });

    it('con includeInactive incluye a los inactivos y a los de fábricas dadas de baja', async () => {
      const deadFactory = await createFactory({ isActive: false, name: 'Baja SA' });
      const dead = await createManager({ factoryId: deadFactory.id, isActive: false });
      const factory = await createFactory();
      await createManager({ factoryId: factory.id });

      const res = await api.get('/managers?includeInactive=true');

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(2);
      const item = res.body.items.find((m: { id: string }) => m.id === String(dead.id));
      expect(item).toMatchObject({ isActive: false, factory: { active: false, legalName: 'Baja SA' } });
    });

    it('filtra por fábrica, con y sin inactivos, y una fábrica inexistente da una lista vacía', async () => {
      const factory = await createFactory();
      const other = await createFactory();
      const active = await createManager({ factoryId: factory.id });
      const inactive = await createManager({ factoryId: factory.id, isActive: false });
      await createManager({ factoryId: other.id });

      const onlyActive = await api.get(`/managers?factoryId=${factory.id}`);
      const all = await api.get(`/managers?factoryId=${factory.id}&includeInactive=true`);
      const unknown = await api.get('/managers?factoryId=999999');

      expect(onlyActive.body.items.map((m: { id: string }) => m.id)).toEqual([String(active.id)]);
      expect(all.body.items.map((m: { id: string }) => m.id).sort()).toEqual(
        [String(active.id), String(inactive.id)].sort(),
      );
      expect(unknown.status).toBe(200);
      expect(unknown.body.items).toEqual([]);
      expect(unknown.body.total).toBe(0);
    });

    it.each([
      ['nombre', 'JOSE'],
      ['apellido sin acentos', 'gomez'],
      ['mail', 'jose.gomez@edasa.test'],
      ['nombre de la fábrica', 'ELECTRODOMÉSTICOS'],
    ])('busca por %s sin distinguir mayúsculas', async (_name, search) => {
      const factory = await createFactory({ name: 'Electrodomésticos SA' });
      const wanted = await createManager({
        factoryId: factory.id,
        name: 'José',
        lastName: 'Gómez',
        mail: 'jose.gomez@edasa.test',
      });
      const otherFactory = await createFactory({ name: 'Otra Fábrica' });
      const stranger = await createManager({
        factoryId: otherFactory.id,
        name: 'Mario',
        lastName: 'Ruiz',
        mail: 'mario@otra.test',
      });

      const res = await api.get('/managers').query({ search });

      expect(res.status).toBe(200);
      const ids = res.body.items.map((m: { id: string }) => m.id);
      expect(ids).toContain(String(wanted.id));
      expect(ids).not.toContain(String(stranger.id));
    });

    it('no muestra a los encargados de fábricas dadas de baja al buscar con límite', async () => {
      const deadFactory = await createFactory({ isActive: false });
      await createManager({ factoryId: deadFactory.id, name: 'Fantasma', isActive: false });
      const factory = await createFactory();
      const visible = await createManager({ factoryId: factory.id, name: 'Fantasia' });

      const res = await api.get('/managers?search=fanta&limit=8');

      expect(res.status).toBe(200);
      expect(res.body.items.map((m: { id: string }) => m.id)).toEqual([String(visible.id)]);
    });
  });

  describe('permisos', () => {
    it('ERP y EC pueden listar', async () => {
      expect((await api.get('/managers')).status).toBe(200);
      expect((await others.EC.get('/managers')).status).toBe(200);
    });

    it.each([...ROLES_WITHOUT_ACCESS, 'sin sesión'])('responde 403 o 401 con la sesión de %s', async (who) => {
      if (who === 'sin sesión') {
        expectErrorCode(await request(app.getHttpServer()).get('/managers'), 401, 'Unauthorized', 'UNAUTHENTICATED');
      } else {
        expectErrorCode(await others[who].get('/managers'), 403, 'Forbidden', 'FORBIDDEN');
      }
    });
  });
});
