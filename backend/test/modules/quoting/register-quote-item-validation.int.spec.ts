import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectErrorCode } from '../../shared/contract/errors';
import { createPart } from '../../shared/factories/part.factory';
import { FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import {
  aQuoteItemBody,
  createItemRefs,
  ItemRefs,
  withBodyPath,
} from '../../shared/factories/quote-item.factory';
import { clearQuotingTables, createQuotationContext, snapshotQuotingDb } from '../../shared/factories/quoting-db';

const NUMBER_MESSAGE = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';
const QUANTITY_MESSAGE = 'La cantidad tiene que ser un número entero mayor a 0';
const DELIVERY_MESSAGE = 'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0';

/** Campos obligatorios de cada componente, con la ruta del primer elemento. */
const REQUIRED_FIELDS: Record<string, string[]> = {
  material: ['materialId', 'presentation', 'unit', 'supplierId', 'quantity', 'unitPrice'],
  'ownProcesses[0]': ['processTypeId', 'description', 'hoursPerUnit', 'hourlyRate'],
  'outsourcedProcesses[0]': ['name', 'description', 'supplierId', 'totalCost'],
  painting: ['paintType', 'supplierId', 'liters', 'pricePerLiter', 'hoursPerUnit', 'hourlyRate'],
  'spareParts[0]': ['description', 'supplierId', 'quantityPerUnit', 'unitPrice'],
};
const MISSING_FIELD_CASES = Object.entries(REQUIRED_FIELDS).flatMap(([component, fields]) =>
  fields.map((field) => [`${component}.${field}`]),
);

describe('POST /quotations/:quotationId/items (validación)', () => {
  let app: INestApplication;
  let api: Api;
  let roles: Record<string, Api>;
  let refs: ItemRefs;
  let quotationId: number;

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
    const { factory, quote } = await createQuotationContext(api.userId);
    quotationId = quote.id;
    // Plano existente, para que una variante sea válida cuando el caso prueba otro dato.
    await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-450', revision: 'A' });
  });

  /** Envía el cuerpo, espera 400 con ese `details` exacto y comprueba que la base no cambió. */
  async function expectInvalid(body: unknown, details: Array<{ field: string; message: unknown }>) {
    const before = await snapshotQuotingDb();

    const res = await api.post(`/quotations/${quotationId}/items`).send(body as object);

    expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', details);
    expect(await snapshotQuotingDb()).toEqual(before);
  }

  describe('datos del ítem', () => {
    it.each([
      ['quantity', 'Ingresá la cantidad'],
      ['deliveryDays', 'Ingresá el plazo de entrega'],
      ['description', 'Ingresá la descripción del ítem'],
      ['material', 'El material es obligatorio: elegilo de la lista o registrá uno nuevo'],
    ])('rechaza el pedido sin %s', async (field, message) => {
      await expectInvalid(withBodyPath(aQuoteItemBody(refs), field, undefined), [{ field, message }]);
    });

    it.each([
      ['vacía', ''],
      ['de más de 300 caracteres', 'x'.repeat(301)],
    ])('rechaza una descripción %s', async (_name, description) => {
      await expectInvalid(aQuoteItemBody(refs, { description }), [{ field: 'description', message: expect.any(String) }]);
    });

    it.each([[0], [-1], [1.5], ['tres'], [1000001]])('rechaza la cantidad %p', async (quantity) => {
      await expectInvalid(aQuoteItemBody(refs, { quantity }), [{ field: 'quantity', message: QUANTITY_MESSAGE }]);
    });

    it.each([[0], [-1], [1.5], [366]])('rechaza el plazo de entrega %p', async (deliveryDays) => {
      await expectInvalid(aQuoteItemBody(refs, { deliveryDays }), [
        { field: 'deliveryDays', message: DELIVERY_MESSAGE },
      ]);
    });

    it('rechaza un tipo de ítem distinto de pieza individual', async () => {
      await expectInvalid(aQuoteItemBody(refs, { type: 'ASSEMBLY' }), [
        { field: 'type', message: 'En este sprint solo se cotizan piezas individuales.' },
      ]);
    });
  });

  describe('componentes', () => {
    it.each(MISSING_FIELD_CASES)('rechaza el pedido sin %s e informa su ruta', async (path) => {
      await expectInvalid(withBodyPath(aQuoteItemBody(refs), path, undefined), [
        { field: path, message: expect.any(String) },
      ]);
    });

    it.each([
      ['painting.liters', 0],
      ['painting.liters', 1.234],
      ['material.quantity', -1],
      ['ownProcesses[0].hourlyRate', 0],
      ['spareParts[0].unitPrice', 2.505],
    ])('rechaza %s con el valor %p', async (path, value) => {
      await expectInvalid(withBodyPath(aQuoteItemBody(refs), path, value), [{ field: path, message: NUMBER_MESSAGE }]);
    });

    it.each([
      ['material.presentation', 100],
      ['ownProcesses[0].description', 300],
      ['outsourcedProcesses[0].name', 100],
      ['outsourcedProcesses[0].description', 300],
      ['painting.paintType', 100],
      ['spareParts[0].description', 200],
      ['description', 300],
      ['part.name', 120],
      ['part.drawingNumber', 60],
      ['part.revision', 20],
    ])('rechaza %s con más de %p caracteres', async (path, max) => {
      await expectInvalid(withBodyPath(aQuoteItemBody(refs), path, 'x'.repeat(max + 1)), [
        { field: path, message: expect.any(String) },
      ]);
    });

    it('rechaza una variante de más de 500 caracteres', async () => {
      const part = { mode: 'NEW_VARIANT', drawingNumber: 'P-450', revision: 'A', variant: 'x'.repeat(501), name: 'Brida' };

      await expectInvalid(aQuoteItemBody(refs, { part }), [{ field: 'part.variant', message: expect.any(String) }]);
    });

    it.each([
      ['un arreglo de materiales', (b: any) => [b.material]],
      ['dos materiales', (b: any) => [b.material, b.material]],
    ])('rechaza el material como %s', async (_name, build) => {
      const body = aQuoteItemBody(refs);

      await expectInvalid({ ...body, material: build(body) }, [{ field: 'material', message: expect.any(String) }]);
    });
  });

  describe('ruta y permisos', () => {
    it.each([['abc'], ['1.5']])('responde 400 con el quotationId %p', async (id) => {
      const before = await snapshotQuotingDb();

      const res = await api.post(`/quotations/${id}/items`).send(aQuoteItemBody(refs));

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 401 sin token', async () => {
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer())
        .post(`/quotations/${quotationId}/items`)
        .send(aQuoteItemBody(refs));

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([['JT'], ['ERP'], ['ER'], ['AT'], ['AS']])('responde 403 con la sesión de %s', async (role) => {
      const before = await snapshotQuotingDb();

      const res = await roles[role].post(`/quotations/${quotationId}/items`).send(aQuoteItemBody(refs));

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
