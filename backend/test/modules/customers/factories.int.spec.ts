import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { clearCustomersTables } from '../../shared/factories/customers-db';

const FACTORY_KEYS = [
  'active',
  'activeManagerCount',
  'address',
  'categoryId',
  'code',
  'cuit',
  'id',
  'legalName',
  'paymentTerms',
];

describe('Factories (lectura)', () => {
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

  describe('GET /factories', () => {
    it('lista solo las activas, por nombre, con el total, la página y el límite', async () => {
      const category = await createCategory();
      const zeta = await createFactory({ name: 'Zeta SA', code: 'ZET', categoryId: category.id });
      const alfa = await createFactory({ name: 'Alfa SA', code: 'ALF', categoryId: category.id });
      await createFactory({ name: 'Baja SA', code: 'BAJ', categoryId: category.id, isActive: false });

      const res = await api.get('/factories');

      expect(res.status).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual(['items', 'limit', 'page', 'total']);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(20);
      expect(res.body.total).toBe(2);
      expect(res.body.items).toHaveLength(2);
      expect(res.body.items[0]).toMatchObject({
        id: String(alfa.id),
        legalName: 'Alfa SA',
        code: 'ALF',
        cuit: alfa.cuit,
        categoryId: String(category.id),
        activeManagerCount: 0,
      });
      expect(res.body.items[1].id).toBe(String(zeta.id));
    });

    it('con includeInactive incluye las dadas de baja con active false', async () => {
      await createFactory({ name: 'Activa SA' });
      const dead = await createFactory({ name: 'Baja SA', isActive: false });

      const res = await api.get('/factories?includeInactive=true');

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(2);
      const item = res.body.items.find((i: { id: string }) => i.id === String(dead.id));
      expect(item.active).toBe(false);
    });

    it('cuenta en activeManagerCount solo a los encargados activos', async () => {
      const factory = await createFactory();
      await createManager({ factoryId: factory.id });
      await createManager({ factoryId: factory.id });
      await createManager({ factoryId: factory.id, isActive: false });

      const res = await api.get('/factories');

      expect(res.status).toBe(200);
      expect(res.body.items[0].activeManagerCount).toBe(2);
    });

    it('pagina con page y limit, y el total no depende del límite', async () => {
      await createFactory({ name: 'A Fábrica' });
      await createFactory({ name: 'B Fábrica' });
      await createFactory({ name: 'C Fábrica' });

      const first = await api.get('/factories?limit=1');
      const second = await api.get('/factories?page=2&limit=2');

      expect(first.status).toBe(200);
      expect(first.body.items).toHaveLength(1);
      expect(first.body.total).toBe(3);
      expect(second.status).toBe(200);
      expect(second.body).toMatchObject({ page: 2, limit: 2, total: 3 });
      expect(second.body.items.map((i: { legalName: string }) => i.legalName)).toEqual(['C Fábrica']);
    });
  });

  describe('GET /factories (filtros)', () => {
    it.each([
      ['nombre sin acentos ni mayúsculas', 'METALURGICA'],
      ['código en minúsculas', 'msj'],
      ['CUIT con guiones', '30-71234567-1'],
      ['CUIT sin guiones', '30712345671'],
    ])('busca por %s', async (_name, search) => {
      await createFactory({ name: 'Metalúrgica San Justo', code: 'MSJ', cuit: '30712345671' });
      await createFactory({ name: 'Otra Fábrica', code: 'OTR' });

      const res = await api.get('/factories').query({ search });

      expect(res.status).toBe(200);
      expect(res.body.items.map((i: { code: string }) => i.code)).toEqual(['MSJ']);
      expect(res.body.total).toBe(1);
    });

    it('filtra por rubro, y un rubro inexistente da una lista vacía', async () => {
      const a = await createCategory();
      const b = await createCategory();
      const inA = await createFactory({ categoryId: a.id });
      await createFactory({ categoryId: b.id });

      const byCategory = await api.get(`/factories?categoryId=${a.id}`);
      const unknown = await api.get('/factories?categoryId=999999');

      expect(byCategory.status).toBe(200);
      expect(byCategory.body.items.map((i: { id: string }) => i.id)).toEqual([String(inA.id)]);
      expect(unknown.status).toBe(200);
      expect(unknown.body.items).toEqual([]);
      expect(unknown.body.total).toBe(0);
    });
  });

  describe('permisos de lectura', () => {
    it('ERP y EC pueden listar y leer una fábrica', async () => {
      const factory = await createFactory();

      for (const who of [api, others.EC]) {
        expect((await who.get('/factories')).status).toBe(200);
        expect((await who.get(`/factories/${factory.id}`)).status).toBe(200);
      }
    });

    it.each(ROLES_WITHOUT_ACCESS)('responde 403 a la sesión de %s', async (role) => {
      const factory = await createFactory();

      const list = await others[role].get('/factories');
      const one = await others[role].get(`/factories/${factory.id}`);

      expectErrorCode(list, 403, 'Forbidden', 'FORBIDDEN');
      expectErrorCode(one, 403, 'Forbidden', 'FORBIDDEN');
    });

    it('responde 401 sin sesión', async () => {
      const factory = await createFactory();

      const list = await request(app.getHttpServer()).get('/factories');
      const one = await request(app.getHttpServer()).get(`/factories/${factory.id}`);

      expectErrorCode(list, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expectErrorCode(one, 401, 'Unauthorized', 'UNAUTHENTICATED');
    });
  });

  describe('GET /factories/:id', () => {
    it('devuelve el recurso completo, con la condición de pago nula si no tiene', async () => {
      const category = await createCategory();
      const factory = await createFactory({ code: 'ABC', categoryId: category.id, paymentTerms: null });
      await createManager({ factoryId: factory.id });

      const res = await api.get(`/factories/${factory.id}`);

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(FACTORY_KEYS);
      expect(body).toEqual({
        id: String(factory.id),
        legalName: factory.name,
        code: 'ABC',
        cuit: factory.cuit,
        categoryId: String(category.id),
        address: factory.address,
        paymentTerms: null,
        active: true,
        activeManagerCount: 1,
      });
    });

    it('devuelve la fábrica dada de baja con su historial de encargados', async () => {
      const factory = await createFactory({ isActive: false });
      const manager = await createManager({ factoryId: factory.id, isActive: false });

      const one = await api.get(`/factories/${factory.id}`);
      const managers = await api.get(`/managers?factoryId=${factory.id}&includeInactive=true`);

      expect(expectData(one, 200)).toMatchObject({ id: String(factory.id), active: false });
      expect(managers.status).toBe(200);
      expect(managers.body.items.map((m: { id: string; isActive: boolean }) => [m.id, m.isActive])).toEqual([
        [String(manager.id), false],
      ]);
    });

    it('responde 404 si no existe', async () => {
      const res = await api.get('/factories/999999');

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
    });

    it('responde 400 con un id que no es numérico', async () => {
      const res = await api.get('/factories/abc');

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
    });
  });
});
