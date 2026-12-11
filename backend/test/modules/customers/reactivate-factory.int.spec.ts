import { INestApplication } from '@nestjs/common';

import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { aFactoryBody, aCuitDigits, createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { clearCustomersTables, snapshotCustomersDb } from '../../shared/factories/customers-db';

const CASCADE_REASON = 'FACTORY_DEACTIVATED';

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

describe('POST /factories con el CUIT de una fábrica dada de baja', () => {
  let app: INestApplication;
  let api: Api;

  beforeAll(async () => {
    app = await startTestApp();
    api = await signInAs(app, 'ERP');
  });

  afterAll(async () => {
    await clearCustomersTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearCustomersTables();
  });

  it.each(['TDV', 'tdv'])('reactiva la misma fábrica con los datos del cuerpo (código %s)', async (code) => {
    const oldCategory = await createCategory();
    const newCategory = await createCategory();
    const cuit = aCuitDigits();
    const dead = await createFactory({
      name: 'Tornería Del Valle',
      code: 'TDV',
      cuit,
      categoryId: oldCategory.id,
      address: 'Dirección vieja',
      paymentTerms: 'Condición vieja',
      isActive: false,
      deactivatedByUserId: api.userId,
    });

    const res = await api.post('/factories').send(
      aFactoryBody({
        legalName: 'Tornería Del Valle SRL',
        code,
        cuit: dashed(cuit),
        categoryId: newCategory.id,
        address: 'Dirección nueva',
        paymentTerms: 'Transferencia a 30 días',
      }),
    );

    const factory = expectData(res, 200);
    expect(Object.keys(factory).sort()).toEqual(FACTORY_KEYS);
    expect(factory).toEqual({
      id: String(dead.id),
      legalName: 'Tornería Del Valle SRL',
      code: 'TDV',
      cuit,
      categoryId: String(newCategory.id),
      address: 'Dirección nueva',
      paymentTerms: 'Transferencia a 30 días',
      active: true,
      activeManagerCount: 0,
    });
    expect(await getPrisma().factory.count()).toBe(1);
    expect(await getPrisma().factory.findUnique({ where: { id: dead.id } })).toMatchObject({
      isActive: true,
      name: 'Tornería Del Valle SRL',
      code: 'TDV',
      categoryId: newCategory.id,
      address: 'Dirección nueva',
      paymentTerms: 'Transferencia a 30 días',
    });
  });

  it('deja en nulo la dirección y la condición de pago que el cuerpo omite', async () => {
    const category = await createCategory();
    const cuit = aCuitDigits();
    const dead = await createFactory({ code: 'TDV', cuit, categoryId: category.id, isActive: false });

    const res = await api
      .post('/factories')
      .send(aFactoryBody({ code: 'TDV', cuit, categoryId: category.id, address: undefined, paymentTerms: undefined }));

    expect(expectData(res, 200)).toMatchObject({
      id: String(dead.id),
      address: null,
      paymentTerms: null,
      active: true,
    });
    expect(await getPrisma().factory.findUnique({ where: { id: dead.id } })).toMatchObject({
      address: null,
      paymentTerms: null,
    });
  });

  it('rechaza un código distinto del de la fábrica dada de baja y no cambia nada', async () => {
    const category = await createCategory();
    const cuit = aCuitDigits();
    const dead = await createFactory({ code: 'TDV', cuit, categoryId: category.id, isActive: false });
    await createManager({ factoryId: dead.id });
    const before = await snapshotCustomersDb();

    const res = await api.post('/factories').send(aFactoryBody({ code: 'ZZZ', cuit, categoryId: category.id }));

    expectErrorCode(res, 409, 'Conflict', 'FACTORY_CODE_TAKEN', [
      { field: 'code', message: 'El código no coincide con el de la fábrica dada de baja' },
    ]);
    expect(await snapshotCustomersDb()).toEqual(before);
    expect((await getPrisma().factory.findUnique({ where: { id: dead.id } }))?.isActive).toBe(false);
  });

  it('reactiva solo a los encargados dados de baja con la fábrica', async () => {
    const category = await createCategory();
    const cuit = aCuitDigits();
    const bajaDate = new Date('2026-11-20T15:00:00.000Z');
    const olderDate = new Date('2026-10-01T12:00:00.000Z');
    const edasa = await createFactory({
      name: 'EDASA',
      code: 'EDA',
      cuit,
      categoryId: category.id,
      isActive: false,
      deactivatedAt: bajaDate,
      deactivatedByUserId: api.userId,
    });
    const cascade = {
      isActive: false,
      deactivatedAt: bajaDate,
      deactivationReason: CASCADE_REASON,
      deactivatedByUserId: api.userId,
    };
    const laura = await createManager({ factoryId: edasa.id, name: 'Laura', lastName: 'Gómez', ...cascade });
    const sofia = await createManager({ factoryId: edasa.id, name: 'Sofía', lastName: 'Herrera', ...cascade });
    // Baja individual previa, con otro motivo.
    const carlos = await createManager({
      factoryId: edasa.id,
      name: 'Carlos',
      lastName: 'Díaz',
      isActive: false,
      deactivatedAt: olderDate,
      deactivationReason: 'Se jubiló',
      deactivatedByUserId: api.userId,
    });
    // Baja individual el mismo día que la de la fábrica, con otro motivo.
    const marta = await createManager({
      factoryId: edasa.id,
      name: 'Marta',
      isActive: false,
      deactivatedAt: bajaDate,
      deactivationReason: 'Renunció',
      deactivatedByUserId: api.userId,
    });
    // Motivo de cascada, pero de una baja anterior de la fábrica.
    const pablo = await createManager({
      factoryId: edasa.id,
      name: 'Pablo',
      isActive: false,
      deactivatedAt: olderDate,
      deactivationReason: CASCADE_REASON,
      deactivatedByUserId: api.userId,
    });

    const res = await api.post('/factories').send(aFactoryBody({ code: 'EDA', cuit, categoryId: category.id }));

    expect(expectData(res, 200)).toMatchObject({ id: String(edasa.id), active: true, activeManagerCount: 2 });
    const state = async (m: { factoryId: number; id: number }) =>
      (await getPrisma().customer.findUnique({ where: { factoryId_id: { factoryId: m.factoryId, id: m.id } } }))
        ?.isActive;
    expect(await state(laura)).toBe(true);
    expect(await state(sofia)).toBe(true);
    expect(await state(carlos)).toBe(false);
    expect(await state(marta)).toBe(false);
    expect(await state(pablo)).toBe(false);
  });
});
