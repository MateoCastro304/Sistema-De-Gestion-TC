import { INestApplication } from '@nestjs/common';

import { SupplierType } from '../../../src/generated/prisma/enums';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { aSupplier, aValidCuit, createSupplier } from '../../shared/factories/supplier-factory';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

// Los errores de proveedores todavía usan el formato del Sprint 1 (`field` suelto en los 409, sin `code`).
// Es la deuda que declara el contrato vigente (§5.2 y D-78): acá se comprueba lo que ese formato informa.

/** Claves de un proveedor sin ningún opcional: los vacíos se omiten, no viajan como `null`. */
const REQUIRED_KEYS = ['active', 'createdAt', 'id', 'legalName', 'supplierType', 'updatedAt'];

type StoredSupplier = NonNullable<Parameters<typeof createSupplier>[0]>;

const digitsOf = (cuit: string) => cuit.replace(/-/g, '');

function findStoredSuppliers() {
  return getPrisma().supplier.findMany({ orderBy: { id: 'asc' } });
}

async function createSuppliers(suppliers: StoredSupplier[]) {
  for (const supplier of suppliers) {
    await createSupplier(supplier);
  }
}

function legalNamesOf(items: { legalName: string }[]): string[] {
  return items.map((item) => item.legalName).sort();
}

describe('Suppliers', () => {
  let app: INestApplication;
  let api: Api;

  beforeAll(async () => {
    app = await startTestApp();
    api = await signInAs(app, 'AT');
  });

  afterAll(async () => {
    await stopTestApp();
  });

  beforeEach(async () => {
    await getPrisma().supplier.deleteMany();
  });

  describe('POST /suppliers', () => {
    it('registra el proveedor, guarda el CUIT sin guiones y lo devuelve con ellos', async () => {
      const payload = aSupplier({ contactPhone: '+5493514445678' });

      const response = await api.post('/suppliers').send(payload);

      const body = expectData(response, 201);
      const stored = await getPrisma().supplier.findFirstOrThrow({ where: { legalName: payload.legalName } });
      expect(body).toEqual({
        ...payload,
        id: stored.id,
        active: true,
        createdAt: stored.createdAt.toISOString(),
        updatedAt: stored.updatedAt.toISOString(),
      });
      expect(stored).toMatchObject({ ...payload, cuit: digitsOf(payload.cuit!), isActive: true });
    });

    it('solo exige la razón social y el tipo, y omite los opcionales vacíos', async () => {
      const response = await api.post('/suppliers').send({ legalName: 'Minimo SA', supplierType: 'PROCESS' });

      const body = expectData(response, 201);
      expect(Object.keys(body).sort()).toEqual(REQUIRED_KEYS);
      expect(body).toMatchObject({ legalName: 'Minimo SA', supplierType: 'PROCESS', active: true });
      expect(await findStoredSuppliers()).toMatchObject([
        { id: body.id, legalName: 'Minimo SA', supplierType: SupplierType.PROCESS, cuit: null, isActive: true },
      ]);
    });

    it('responde 400 si falta el tipo de proveedor y no guarda nada', async () => {
      const before = await findStoredSuppliers();

      const response = await api.post('/suppliers').send(aSupplier({ supplierType: undefined }));

      expect(response.status).toBe(400);
      expect(await findStoredSuppliers()).toEqual(before);
    });

    const takenCuit = aValidCuit();

    it.each([
      // La razón social es única sin distinguir mayúsculas.
      { field: 'legalName', existing: { legalName: 'CorBlock' }, sent: { legalName: 'corblock' } },
      { field: 'cuit', existing: { cuit: digitsOf(takenCuit) }, sent: { cuit: takenCuit } },
    ])('responde 409 si $field ya es de un proveedor activo', async ({ field, existing, sent }) => {
      await createSupplier(existing);
      const before = await findStoredSuppliers();

      const response = await api.post('/suppliers').send(aSupplier(sent));

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ statusCode: 409, error: 'Conflict', field });
      expect(await findStoredSuppliers()).toEqual(before);
    });

    it('permite repetir la razón social y el CUIT de un proveedor dado de baja', async () => {
      const cuit = aValidCuit();
      const inactive = await createSupplier({ legalName: 'EDASA', cuit: digitsOf(cuit), isActive: false });

      const response = await api.post('/suppliers').send(aSupplier({ legalName: 'EDASA', cuit }));

      const body = expectData(response, 201);
      expect(body.id).not.toBe(inactive.id);
      expect(body.active).toBe(true);
      expect(await findStoredSuppliers()).toMatchObject([
        { id: inactive.id, isActive: false },
        { id: body.id, legalName: 'EDASA', cuit: digitsOf(cuit), isActive: true },
      ]);
    });
  });

  describe('GET /suppliers', () => {
    it('devuelve la primera página con el total', async () => {
      await createSupplier();
      await createSupplier();
      await createSupplier();
      await createSupplier();

      const response = await api.get('/suppliers');

      const body = expectData(response, 200);
      expect(Object.keys(body).sort()).toEqual(['items', 'limit', 'page', 'total']);
      expect(body).toMatchObject({ total: 4, page: 1, limit: 20 });
      expect(body.items).toHaveLength(4);
      expect(Object.keys(body.items[0]).sort()).toEqual(REQUIRED_KEYS);
    });

    const searchedCuit = aValidCuit();

    it.each([
      {
        criterion: 'el tipo',
        query: 'type=PAINT',
        suppliers: [
          { legalName: 'Pintura Uno', supplierType: SupplierType.PAINT },
          { legalName: 'Pintura Dos', supplierType: SupplierType.PAINT },
          { legalName: 'Material', supplierType: SupplierType.MATERIAL },
          { legalName: 'Proceso', supplierType: SupplierType.PROCESS },
        ],
        expected: ['Pintura Dos', 'Pintura Uno'],
      },
      {
        criterion: 'la razón social',
        query: 'search=co',
        suppliers: [
          { legalName: 'OxyCam' },
          { legalName: 'Edasa' },
          { legalName: 'Coca Cola Andina SA' },
          { legalName: 'CorBlock' },
        ],
        expected: ['Coca Cola Andina SA', 'CorBlock'],
      },
      {
        criterion: 'el nombre del contacto',
        query: 'search=fernandez',
        suppliers: [{ legalName: 'Aceros del Sur', contactName: 'Diego Fernandez' }, { legalName: 'Otro Proveedor' }],
        expected: ['Aceros del Sur'],
      },
      {
        // Se busca con guiones; en la base son 11 dígitos sin separadores.
        criterion: 'el CUIT, sin importar los guiones',
        query: `search=${searchedCuit.slice(0, 5)}`,
        suppliers: [{ legalName: 'Aceros del Sur', cuit: digitsOf(searchedCuit) }, { legalName: 'Otro Proveedor' }],
        expected: ['Aceros del Sur'],
      },
    ])('filtra por $criterion', async ({ query, suppliers, expected }) => {
      await createSuppliers(suppliers);

      const response = await api.get(`/suppliers?${query}`);

      const body = expectData(response, 200);
      expect(body.total).toBe(expected.length);
      expect(legalNamesOf(body.items)).toEqual(expected);
    });

    it.each([
      { situation: 'no hay proveedores', suppliers: [], expected: [] },
      {
        situation: 'hay uno dado de baja',
        suppliers: [{ legalName: 'Activo' }, { legalName: 'Inactivo', isActive: false }],
        expected: ['Activo'],
      },
    ])('lista solo los activos cuando $situation', async ({ suppliers, expected }) => {
      await createSuppliers(suppliers);

      const response = await api.get('/suppliers');

      const body = expectData(response, 200);
      expect(body.total).toBe(expected.length);
      expect(legalNamesOf(body.items)).toEqual(expected);
    });

    it('pagina e informa el total del conjunto filtrado', async () => {
      await createSupplier({ legalName: 'A Uno', supplierType: SupplierType.MATERIAL });
      await createSupplier({ legalName: 'B Dos', supplierType: SupplierType.MATERIAL });
      await createSupplier({ legalName: 'C Tres', supplierType: SupplierType.MATERIAL });
      await createSupplier({ legalName: 'D Cuatro', supplierType: SupplierType.PAINT });

      const first = await api.get('/suppliers?type=MATERIAL&limit=2&page=1');
      const second = await api.get('/suppliers?type=MATERIAL&limit=2&page=2');

      expect(expectData(first, 200)).toMatchObject({ total: 3, page: 1, limit: 2 });
      expect(first.body.items).toHaveLength(2);
      expect(expectData(second, 200)).toMatchObject({ total: 3, page: 2, limit: 2 });
      expect(second.body.items).toHaveLength(1);
    });

    it.each([
      { reason: 'el límite supera el máximo', query: 'limit=1000' },
      { reason: 'el tipo no existe', query: 'type=PAI' },
    ])('responde 400 si $reason', async ({ query }) => {
      const response = await api.get(`/suppliers?${query}`);

      expect(response.status).toBe(400);
    });
  });

  describe('GET /suppliers/:id', () => {
    it('devuelve el proveedor sin envoltorio, con el CUIT con guiones', async () => {
      const cuit = aValidCuit();
      const supplier = await createSupplier({ legalName: 'CorBlock', cuit: digitsOf(cuit), contactName: 'Diego' });

      const response = await api.get(`/suppliers/${supplier.id}`);

      expect(expectData(response, 200)).toEqual({
        id: supplier.id,
        legalName: 'CorBlock',
        supplierType: 'MATERIAL',
        cuit,
        contactName: 'Diego',
        active: true,
        createdAt: supplier.createdAt.toISOString(),
        updatedAt: supplier.updatedAt.toISOString(),
      });
    });

    it.each([
      { situation: 'no existe', isStored: false },
      { situation: 'está dado de baja', isStored: true },
    ])('responde 404 si el proveedor $situation', async ({ isStored }) => {
      const id = isStored ? (await createSupplier({ isActive: false })).id : 999999;

      const response = await api.get(`/suppliers/${id}`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
    });

    it('responde 400 si el id no es numérico', async () => {
      const response = await api.get('/suppliers/abc');

      expect(response.status).toBe(400);
    });
  });

  describe('PATCH /suppliers/:id', () => {
    it('modifica los campos enviados y borra el opcional enviado en null', async () => {
      const supplier = await createSupplier({ legalName: 'Aceros del Sur', contactName: 'Diego' });
      const changes = { address: 'Nueva direccion 123', observation: 'Entrega los martes' };

      const response = await api.patch(`/suppliers/${supplier.id}`).send({ ...changes, contactName: null });

      const body = expectData(response, 200);
      const stored = await getPrisma().supplier.findUniqueOrThrow({ where: { id: supplier.id } });
      expect(body).toEqual({
        ...changes,
        id: supplier.id,
        legalName: 'Aceros del Sur',
        supplierType: 'MATERIAL',
        active: true,
        createdAt: supplier.createdAt.toISOString(),
        updatedAt: stored.updatedAt.toISOString(),
      });
      expect(stored).toMatchObject({ ...changes, legalName: 'Aceros del Sur', contactName: null, isActive: true });
    });

    const otherCuit = aValidCuit();

    it.each([
      { field: 'legalName', sent: { legalName: 'OTRO PROVEEDOR' } },
      { field: 'cuit', sent: { cuit: otherCuit } },
    ])('responde 409 si $field ya es de otro proveedor activo y no modifica nada', async ({ field, sent }) => {
      await createSupplier({ legalName: 'Otro Proveedor', cuit: digitsOf(otherCuit) });
      const supplier = await createSupplier({ legalName: 'Aceros del Sur' });
      const before = await findStoredSuppliers();

      const response = await api.patch(`/suppliers/${supplier.id}`).send(sent);

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ statusCode: 409, error: 'Conflict', field });
      expect(await findStoredSuppliers()).toEqual(before);
    });

    it('responde 404 si el proveedor está dado de baja y no lo modifica', async () => {
      const supplier = await createSupplier({ legalName: 'Dado de baja', isActive: false });
      const before = await findStoredSuppliers();

      const response = await api.patch(`/suppliers/${supplier.id}`).send({ address: 'Nueva direccion 123' });

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
      expect(await findStoredSuppliers()).toEqual(before);
    });

    it('responde 400 si se intenta cambiar el tipo de proveedor y no lo modifica', async () => {
      const supplier = await createSupplier({ legalName: 'Aceros del Sur' });
      const before = await findStoredSuppliers();

      const response = await api.patch(`/suppliers/${supplier.id}`).send({ supplierType: 'PAINT' });

      expect(response.status).toBe(400);
      expect(await findStoredSuppliers()).toEqual(before);
    });
  });

  describe('DELETE /suppliers/:id', () => {
    it('da de baja solo ese proveedor y conserva la fila', async () => {
      const supplier = await createSupplier({ legalName: 'CorBlock' });
      await createSupplier({ legalName: 'Sigue activo' });
      const [target, other] = await findStoredSuppliers();

      const response = await api.delete(`/suppliers/${supplier.id}`);

      expectNoContent(response);
      expect(await findStoredSuppliers()).toEqual([{ ...target, isActive: false, updatedAt: expect.any(Date) }, other]);
    });

    it('responde 404 si el proveedor ya está dado de baja y no lo toca', async () => {
      const supplier = await createSupplier({ legalName: 'CorBlock', isActive: false });
      const before = await findStoredSuppliers();

      const response = await api.delete(`/suppliers/${supplier.id}`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ statusCode: 404, error: 'Not Found' });
      expect(await findStoredSuppliers()).toEqual(before);
    });
  });
});
