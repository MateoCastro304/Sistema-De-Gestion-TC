import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { expectData, expectError } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { aFactoryBody, aCuitDigits, createFactory } from '../../shared/factories/factory.factory';
import { clearCustomersTables, snapshotCustomersDb } from '../../shared/factories/customers-db';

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

const CODE_FORMAT_DETAILS = [
  {
    field: 'code',
    message:
      'Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)',
  },
];
const CODE_REQUIRED_DETAILS = [{ field: 'code', message: 'El código es obligatorio' }];
const CODE_TAKEN_DETAILS = [{ field: 'code', message: 'El código ya está en uso' }];

describe('POST /factories', () => {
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

  describe('alta', () => {
    it('registra la fábrica activa con el código en mayúsculas, el CUIT sin guiones y la condición de pago', async () => {
      const category = await createCategory();
      const body = aFactoryBody({
        legalName: 'Metalúrgica San Justo',
        code: 'msj',
        cuit: '30-71234567-1',
        categoryId: category.id,
        address: 'Ruta 9 km 12',
        paymentTerms: '30 días fecha factura',
      });

      const res = await api.post('/factories').send(body);

      const factory = expectData(res, 201);
      expect(Object.keys(factory).sort()).toEqual(FACTORY_KEYS);
      expect(factory).toEqual({
        id: expect.any(String),
        legalName: 'Metalúrgica San Justo',
        code: 'MSJ',
        cuit: '30712345671',
        categoryId: String(category.id),
        address: 'Ruta 9 km 12',
        paymentTerms: '30 días fecha factura',
        active: true,
        activeManagerCount: 0,
      });
      const saved = await getPrisma().factory.findMany();
      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        id: Number(factory.id),
        name: 'Metalúrgica San Justo',
        code: 'MSJ',
        cuit: '30712345671',
        paymentTerms: '30 días fecha factura',
        isActive: true,
      });
    });

    it('registra sin CUIT, dirección ni condición de pago', async () => {
      const category = await createCategory();
      const body = aFactoryBody({
        categoryId: category.id,
        cuit: undefined,
        address: undefined,
        paymentTerms: undefined,
      });

      const res = await api.post('/factories').send(body);

      const factory = expectData(res, 201);
      expect(Object.keys(factory).sort()).toEqual(FACTORY_KEYS);
      expect(factory).toMatchObject({
        cuit: null,
        address: null,
        paymentTerms: null,
        active: true,
        activeManagerCount: 0,
      });
      const saved = await getPrisma().factory.findUnique({ where: { id: Number(factory.id) } });
      expect(saved).toMatchObject({ cuit: null, address: null, paymentTerms: null });
    });

    it('ignora los campos desconocidos del cuerpo', async () => {
      const category = await createCategory();
      const body = { ...aFactoryBody({ categoryId: category.id }), id: 999999, active: false };

      const res = await api.post('/factories').send(body);

      const factory = expectData(res, 201);
      expect(factory.id).not.toBe('999999');
      expect(factory.active).toBe(true);
      const saved = await getPrisma().factory.findUnique({ where: { id: Number(factory.id) } });
      expect(saved?.isActive).toBe(true);
    });

    it.each([
      ['sin código', undefined, CODE_REQUIRED_DETAILS],
      ['con un código de dos caracteres', 'OX', CODE_FORMAT_DETAILS],
    ])('rechaza %s y no guarda nada', async (_name, code, details) => {
      const category = await createCategory();
      const before = await snapshotCustomersDb();

      const res = await api.post('/factories').send(aFactoryBody({ categoryId: category.id, code }));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', details);
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });

  describe('unicidad', () => {
    it('rechaza un código ya usado sin distinguir mayúsculas', async () => {
      const category = await createCategory();
      await createFactory({ code: 'OXY', categoryId: category.id });
      const before = await snapshotCustomersDb();

      const res = await api.post('/factories').send(aFactoryBody({ categoryId: category.id, code: 'oxy' }));

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_CODE_TAKEN', CODE_TAKEN_DETAILS);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('no reutiliza el código de una fábrica dada de baja', async () => {
      const category = await createCategory();
      await createFactory({ code: 'TDV', cuit: null, isActive: false, categoryId: category.id });
      const before = await snapshotCustomersDb();

      const res = await api.post('/factories').send(aFactoryBody({ categoryId: category.id, code: 'TDV' }));

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_CODE_TAKEN', CODE_TAKEN_DETAILS);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('rechaza el CUIT de una fábrica activa', async () => {
      const category = await createCategory();
      const cuit = aCuitDigits();
      await createFactory({ cuit, categoryId: category.id });
      const before = await snapshotCustomersDb();

      const res = await api
        .post('/factories')
        .send(
          aFactoryBody({ categoryId: category.id, cuit: `${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}` }),
        );

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_CUIT_TAKEN', [{ field: 'cuit', message: expect.any(String) }]);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('rechaza el nombre de una fábrica activa', async () => {
      const category = await createCategory();
      await createFactory({ name: 'Metalúrgica Repetida', categoryId: category.id });
      const before = await snapshotCustomersDb();

      const res = await api
        .post('/factories')
        .send(aFactoryBody({ categoryId: category.id, legalName: 'Metalúrgica Repetida' }));

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_NAME_TAKEN', [
        { field: 'legalName', message: 'Ya existe una fábrica activa con ese nombre' },
      ]);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('permite el nombre de una fábrica dada de baja', async () => {
      const category = await createCategory();
      await createFactory({ name: 'Nombre Reutilizable', isActive: false, categoryId: category.id });

      const res = await api
        .post('/factories')
        .send(aFactoryBody({ categoryId: category.id, legalName: 'Nombre Reutilizable' }));

      const factory = expectData(res, 201);
      expect(await getPrisma().factory.count({ where: { name: 'Nombre Reutilizable' } })).toBe(2);
      expect(await getPrisma().factory.count({ where: { id: Number(factory.id), isActive: true } })).toBe(1);
    });
  });

  describe('permisos', () => {
    it.each(['EC', ...ROLES_WITHOUT_ACCESS])('responde 403 con la sesión de %s y no guarda nada', async (role) => {
      const category = await createCategory();
      const before = await snapshotCustomersDb();

      const res = await others[role].post('/factories').send(aFactoryBody({ categoryId: category.id }));

      expectError(res, 403, 'Forbidden');
      expect(res.body.code).toBe('FORBIDDEN');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 401 sin sesión y no guarda nada', async () => {
      const category = await createCategory();
      const before = await snapshotCustomersDb();

      const res = await request(app.getHttpServer())
        .post('/factories')
        .send(aFactoryBody({ categoryId: category.id }));

      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('UNAUTHENTICATED');
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });
});
