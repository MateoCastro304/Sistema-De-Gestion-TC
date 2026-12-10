import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { aFileBody } from '../../shared/factories/file.factory';
import { createManager } from '../../shared/factories/manager.factory';
import {
  aQuotationRequestBody,
  clearQuotingTables,
  createAssignee,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { deleteTestUsers } from '../../shared/factories/user.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const REQUEST_KEYS = [
  'assignee',
  'code',
  'createdAt',
  'customerReference',
  'description',
  'dismissal',
  'documents',
  'factory',
  'id',
  'manager',
  'number',
  'quotations',
  'requestDate',
  'status',
];

const ROLES_THAT_CANNOT_REGISTER = ['EC', 'AT', 'JT', 'ER', 'AS'];

const detail = (field: string) => ({ field, message: expect.any(String) });

describe('Registro de solicitudes de cotización', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ROLES_THAT_CANNOT_REGISTER);
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    await clearQuotingTables();
    await deleteTestUsers();
  });

  /** Un encargado activo, un EC activo y el cuerpo de un alta válida con los dos. */
  async function aValidRegistration(overrides: Record<string, unknown> = {}) {
    const manager = await createManager();
    const assignee = await createAssignee();
    const body = aQuotationRequestBody({
      factoryId: String(manager.factoryId),
      managerId: String(manager.id),
      assigneeId: assignee.id,
      ...overrides,
    });

    return { manager, assignee, body };
  }

  describe('POST /quotation-requests', () => {
    it('registra la solicitud en PENDING, con número, asignada y sin cotizaciones', async () => {
      const category = await createCategory({ name: 'Autopartes' });
      const factory = await createFactory({
        name: 'EDASA',
        code: 'EDA',
        cuit: '30712345671',
        paymentTerms: '30 días fecha factura',
        categoryId: category.id,
      });
      const manager = await createManager({
        factoryId: factory.id,
        name: 'Laura',
        lastName: 'Gómez',
        mail: 'compras@edasa.com',
        phone: '+54 351 555-0001',
      });
      const assignee = await createAssignee({ firstName: 'Federico', lastName: 'Paz' });
      const body = aQuotationRequestBody({
        factoryId: String(factory.id),
        managerId: String(manager.id),
        assigneeId: assignee.id,
      });

      const res = await api.post('/quotation-requests').send(body);

      const created = expectData(res, 201);
      expect(Object.keys(created).sort()).toEqual(REQUEST_KEYS);
      expect(created).toEqual({
        id: expect.any(Number),
        number: 1,
        code: 'COT-1',
        status: 'PENDING',
        requestDate: '2026-11-19',
        customerReference: '4512',
        description: body.description,
        manager: {
          factoryId: String(factory.id),
          id: String(manager.id),
          firstName: 'Laura',
          lastName: 'Gómez',
          mail: 'compras@edasa.com',
          phone: '+54 351 555-0001',
          active: true,
        },
        factory: {
          id: String(factory.id),
          legalName: 'EDASA',
          code: 'EDA',
          cuit: '30712345671',
          categoryName: 'Autopartes',
          paymentTerms: '30 días fecha factura',
          active: true,
        },
        assignee: { id: assignee.id, firstName: 'Federico', lastName: 'Paz' },
        documents: [],
        quotations: [],
        dismissal: null,
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/),
      });
      const saved = await getPrisma().quoteRequest.findMany({ include: { status: true } });
      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        id: created.id,
        number: 1,
        status: { scope: 'QUOTE_REQUEST', name: 'PENDING' },
        managerFactoryId: factory.id,
        managerCustomerId: manager.id,
        assignedUserId: assignee.id,
        createdByUserId: api.userId,
        requestDate: new Date('2026-11-19'),
        customerReference: '4512',
        description: body.description,
        dismissedAt: null,
      });
      expect(await getPrisma().quote.count()).toBe(0);
    });

    it('la primera alta recibe el número 1 y el código COT-1', async () => {
      const { body } = await aValidRegistration();

      const res = await api.post('/quotation-requests').send(body);

      expect(expectData(res, 201)).toMatchObject({ number: 1, code: 'COT-1' });
      expect(await getPrisma().quoteRequest.count({ where: { number: 1 } })).toBe(1);
    });

    it('la alta siguiente a la solicitud N recibe N+1', async () => {
      await createQuotationRequest({ userId: api.userId, number: 41 });
      const { body } = await aValidRegistration();

      const res = await api.post('/quotation-requests').send(body);

      expect(expectData(res, 201)).toMatchObject({ number: 42, code: 'COT-42' });
      expect(await getPrisma().quoteRequest.count({ where: { number: 42 } })).toBe(1);
    });

    it('dos altas simultáneas reciben números distintos', async () => {
      const { body } = await aValidRegistration();

      const responses = await Promise.all([
        api.post('/quotation-requests').send(body),
        api.post('/quotation-requests').send(body),
      ]);

      const created = responses.map((res) => expectData(res, 201));
      expect(created.map((item) => item.number).sort()).toEqual([1, 2]);
      for (const item of created) {
        expect(item.code).toBe(`COT-${item.number}`);
      }
      const saved = await getPrisma().quoteRequest.findMany({ orderBy: { number: 'asc' } });
      expect(saved.map((row) => row.number)).toEqual([1, 2]);
    });

    it.each([
      ['ausente', undefined],
      ['null', null],
      ['vacío', ''],
    ])('con el número de pedido %s guarda null', async (_name, customerReference) => {
      const { body } = await aValidRegistration({ customerReference });

      const res = await api.post('/quotation-requests').send(body);

      const created = expectData(res, 201);
      expect(created.customerReference).toBeNull();
      const saved = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: created.id } });
      expect(saved.customerReference).toBeNull();
    });
  });

  describe('datos de entrada', () => {
    it.each([
      ['sin encargado', 'managerId', undefined],
      ['sin fecha', 'requestDate', undefined],
      ['sin descripción', 'description', undefined],
      ['con la descripción vacía', 'description', ''],
      ['sin Encargado de Cotización', 'assigneeId', undefined],
    ])('rechaza un pedido %s y no guarda nada', async (_name, field, value) => {
      const { body } = await aValidRegistration();
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send({ ...body, [field]: value });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail(field)]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('señala cada campo pendiente cuando faltan todos', async () => {
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send({});

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR');
      const details = [...res.body.details].sort((a, b) => a.field.localeCompare(b.field));
      expect(details).toEqual([
        detail('assigneeId'),
        detail('description'),
        detail('managerId'),
        detail('requestDate'),
      ]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('señala en managerId la fábrica ausente', async () => {
      const { body } = await aValidRegistration({ factoryId: undefined });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('managerId')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each(['managerId', 'factoryId'])('señala en managerId un %s que no es numérico', async (field) => {
      const { body } = await aValidRegistration();
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send({ ...body, [field]: 'abc' });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('managerId')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['customerReference', 60, 201],
      ['customerReference', 61, 400],
      ['description', 1000, 201],
      ['description', 1001, 400],
    ])('con %s de %i caracteres responde %i', async (field, length, status) => {
      const value = 'a'.repeat(length);
      const { body } = await aValidRegistration({ [field]: value });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      if (status === 201) {
        const created = expectData(res, 201);
        expect(created[field]).toBe(value);
        const saved = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: created.id } });
        expect(saved).toMatchObject({ [field]: value });
      } else {
        expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail(field)]);
        expect(await snapshotQuotingDb()).toEqual(before);
      }
    });
  });

  describe('encargado cliente y asignado', () => {
    it('rechaza un encargado que no es de esa fábrica', async () => {
      const otherManager = await createManager();
      const { body } = await aValidRegistration({ managerId: String(otherManager.id) });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('managerId')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each([
      ['dado de baja', true],
      ['de una fábrica dada de baja', false],
    ])('rechaza un encargado %s', async (_name, factoryIsActive) => {
      const factory = await createFactory({ isActive: factoryIsActive });
      const manager = await createManager({ factoryId: factory.id, isActive: false });
      const { body } = await aValidRegistration({ factoryId: String(factory.id), managerId: String(manager.id) });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 422, 'Unprocessable Content', 'REQUESTER_INACTIVE');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('rechaza un asignado que no corresponde a ningún usuario', async () => {
      const { body } = await aValidRegistration({ assigneeId: 999999 });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 422, 'Unprocessable Content', 'ASSIGNEE_NOT_AVAILABLE');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('responde 404 si la fábrica no existe', async () => {
      const { body } = await aValidRegistration({ factoryId: '999999' });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 404, 'Not Found', 'FACTORY_NOT_FOUND');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });

  describe('permisos y orden de evaluación', () => {
    it.each(ROLES_THAT_CANNOT_REGISTER)('responde 403 con la sesión de %s y no guarda nada', async (role) => {
      const { body } = await aValidRegistration();
      const before = await snapshotQuotingDb();

      const res = await others[role].post('/quotation-requests').send(body);

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(res.body.details).toBeUndefined();
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('informa el dato faltante antes que el asignado no disponible', async () => {
      const { body } = await aValidRegistration({ description: undefined, assigneeId: 999999 });
      const before = await snapshotQuotingDb();

      const res = await api.post('/quotation-requests').send(body);

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail('description')]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('exige la sesión antes de validar los datos', async () => {
      const before = await snapshotQuotingDb();

      const res = await request(app.getHttpServer()).post('/quotation-requests').send({});

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it('exige el permiso antes de validar los datos, en el alta y en la documentación', async () => {
      const quotationRequest = await createQuotationRequest({ userId: api.userId });
      const before = await snapshotQuotingDb();

      const registration = await others.EC.post('/quotation-requests').send({});
      const upload = await others.EC.post(`/quotation-requests/${quotationRequest.id}/documents`).send(
        aFileBody({ fileName: 'plano.doc' }),
      );

      expectErrorCode(registration, 403, 'Forbidden', 'FORBIDDEN');
      expectErrorCode(upload, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
