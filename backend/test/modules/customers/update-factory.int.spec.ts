import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { aCuitDigits, createFactory } from '../../shared/factories/factory.factory';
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

function dashed(cuit: string): string {
  return `${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}`;
}

describe('PATCH /factories/:id', () => {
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

  describe('modificación', () => {
    it('modifica nombre, rubro, dirección y condición de pago sin cambiar el código', async () => {
      const oldCategory = await createCategory();
      const newCategory = await createCategory();
      const factory = await createFactory({
        code: 'ABC',
        categoryId: oldCategory.id,
        paymentTerms: 'Cheque a 60 días',
      });

      const res = await api.patch(`/factories/${factory.id}`).send({
        legalName: 'Nombre Nuevo SA',
        categoryId: newCategory.id,
        address: 'Calle Nueva 123',
        paymentTerms: 'Transferencia a 30 días',
      });

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(FACTORY_KEYS);
      expect(body).toEqual({
        id: String(factory.id),
        legalName: 'Nombre Nuevo SA',
        code: 'ABC',
        cuit: factory.cuit,
        categoryId: String(newCategory.id),
        address: 'Calle Nueva 123',
        paymentTerms: 'Transferencia a 30 días',
        active: true,
        activeManagerCount: 0,
      });
      expect(await getPrisma().factory.findUnique({ where: { id: factory.id } })).toMatchObject({
        name: 'Nombre Nuevo SA',
        code: 'ABC',
        categoryId: newCategory.id,
        paymentTerms: 'Transferencia a 30 días',
      });
    });

    it('permite poner el CUIT en una fábrica sin él y borrarlo después', async () => {
      const cuit = aCuitDigits();
      const factory = await createFactory({ cuit: null });

      const set = await api.patch(`/factories/${factory.id}`).send({ cuit: dashed(cuit) });
      const savedWithCuit = await getPrisma().factory.findUnique({ where: { id: factory.id } });
      const cleared = await api.patch(`/factories/${factory.id}`).send({ cuit: null });
      const savedWithout = await getPrisma().factory.findUnique({ where: { id: factory.id } });

      expect(expectData(set, 200).cuit).toBe(cuit);
      expect(savedWithCuit?.cuit).toBe(cuit);
      expect(expectData(cleared, 200).cuit).toBeNull();
      expect(savedWithout?.cuit).toBeNull();
    });

    it('rechaza el código en el cuerpo y no cambia nada', async () => {
      const factory = await createFactory({ code: 'ABC' });
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${factory.id}`).send({ code: 'XYZ' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
        { field: 'code', message: 'El código no se puede modificar' },
      ]);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it.each([
      ['activa', false],
      ['dada de baja', true],
    ])('rechaza el CUIT de otra fábrica %s', async (_name, inactive) => {
      const taken = aCuitDigits();
      await createFactory({ cuit: taken, isActive: !inactive });
      const factory = await createFactory();
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${factory.id}`).send({ cuit: dashed(taken) });

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_CUIT_TAKEN', [{ field: 'cuit', message: expect.any(String) }]);
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('rechaza el nombre de otra fábrica activa y permite el de una dada de baja', async () => {
      await createFactory({ name: 'Nombre Activo' });
      await createFactory({ name: 'Nombre De Baja', isActive: false });
      const factory = await createFactory();
      const before = await snapshotCustomersDb();

      const rejected = await api.patch(`/factories/${factory.id}`).send({ legalName: 'Nombre Activo' });
      const afterRejected = await snapshotCustomersDb();
      const allowed = await api.patch(`/factories/${factory.id}`).send({ legalName: 'Nombre De Baja' });

      expectErrorCode(rejected, 409, 'Conflict', 'FACTORY_NAME_TAKEN', [
        { field: 'legalName', message: 'Ya existe una fábrica activa con ese nombre' },
      ]);
      expect(afterRejected).toEqual(before);
      expect(expectData(allowed, 200).legalName).toBe('Nombre De Baja');
    });
  });

  describe('estado y permisos', () => {
    it('rechaza modificar una fábrica dada de baja', async () => {
      const factory = await createFactory({ isActive: false });
      const before = await snapshotCustomersDb();

      const res = await api.patch(`/factories/${factory.id}`).send({ legalName: 'Otro Nombre' });

      expectErrorCode(res, 409, 'Conflict', 'FACTORY_INACTIVE');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 404 si no existe', async () => {
      const res = await api.patch('/factories/999999').send({ legalName: 'X' });

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
    });

    it.each(['EC', ...ROLES_WITHOUT_ACCESS])('responde 403 con la sesión de %s y no cambia nada', async (role) => {
      const factory = await createFactory();
      const before = await snapshotCustomersDb();

      const res = await others[role].patch(`/factories/${factory.id}`).send({ legalName: 'Otro Nombre' });

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotCustomersDb()).toEqual(before);
    });

    it('responde 401 sin sesión y no cambia nada', async () => {
      const factory = await createFactory();
      const before = await snapshotCustomersDb();

      const res = await request(app.getHttpServer()).patch(`/factories/${factory.id}`).send({ legalName: 'Otro' });

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotCustomersDb()).toEqual(before);
    });
  });
});
