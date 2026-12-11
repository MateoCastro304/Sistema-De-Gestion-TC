import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createRequestFile } from '../../shared/factories/file.factory';
import { createManager } from '../../shared/factories/manager.factory';
import {
  clearQuotingTables,
  createAssignee,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import { createQuote } from '../../shared/factories/quote-request.factory';
import { deleteTestUsers } from '../../shared/factories/user.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

const NO_DOCUMENTS = { REQUEST_PDF: 0, DRAWING: 0, PATTERN_PHOTO: 0, MODEL_3D: 0 };
const SOME_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';

const detail = (field: string) => ({ field, message: expect.any(String) });

describe('Consulta de solicitudes de cotización', () => {
  let app: INestApplication;
  let api: Api;
  let others: Record<string, Api>;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
    api = await signInAs(app, 'ERP');
    others = await signInEachRole(app, ROLES_WITHOUT_ACCESS);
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

  /** Una solicitud con todos los datos que muestran el listado y el detalle. */
  async function aStoredRequest(number: number) {
    const category = await createCategory({ name: `Autopartes ${number}` });
    const factory = await createFactory({ name: `EDASA ${number}`, categoryId: category.id });
    const manager = await createManager({ factoryId: factory.id, name: 'Laura', lastName: 'Gómez' });
    const assignee = await createAssignee({ firstName: 'Federico', lastName: 'Paz' });
    const quotationRequest = await createQuotationRequest({
      userId: api.userId,
      manager,
      assigneeId: assignee.id,
      number,
      customerReference: '4512',
      description: 'Eje de transmisión',
    });

    return { category, factory, manager, assignee, quotationRequest };
  }

  type StoredRequest = Awaited<ReturnType<typeof aStoredRequest>>;

  function summaryOf(stored: StoredRequest, documentCounts: Record<string, number>) {
    const { factory, manager, assignee, quotationRequest } = stored;
    return {
      id: quotationRequest.id,
      number: quotationRequest.number,
      code: `COT-${quotationRequest.number}`,
      status: 'PENDING',
      requestDate: '2026-11-19',
      customerReference: '4512',
      description: 'Eje de transmisión',
      manager: { factoryId: String(factory.id), id: String(manager.id), firstName: 'Laura', lastName: 'Gómez' },
      factory: { id: String(factory.id), legalName: factory.name, code: factory.code },
      assignee: { id: assignee.id, firstName: 'Federico', lastName: 'Paz' },
      documentCounts,
    };
  }

  describe('GET /quotation-requests', () => {
    it('ordena por número descendente y cuenta los documentos por grupo', async () => {
      const first = await aStoredRequest(5);
      const last = await aStoredRequest(12);
      const middle = await aStoredRequest(7);
      const files = { requestId: last.quotationRequest.id, userId: api.userId };
      await createRequestFile({ ...files, documentType: 'REQUEST_PDF' });
      await createRequestFile({ ...files, documentType: 'DRAWING' });
      await createRequestFile({ ...files, documentType: 'DRAWING' });
      await createRequestFile({ ...files, documentType: 'MODEL_3D', fileName: 'brida.step' });

      const res = await api.get('/quotation-requests');

      expect(expectData(res, 200)).toEqual({
        items: [
          summaryOf(last, { REQUEST_PDF: 1, DRAWING: 2, PATTERN_PHOTO: 0, MODEL_3D: 1 }),
          summaryOf(middle, NO_DOCUMENTS),
          summaryOf(first, NO_DOCUMENTS),
        ],
        total: 3,
        page: 1,
        limit: 20,
      });
    });

    it('no cuenta los archivos sin confirmar', async () => {
      const stored = await aStoredRequest(3);
      const files = { requestId: stored.quotationRequest.id, userId: api.userId };
      await createRequestFile({ ...files, documentType: 'DRAWING' });
      await createRequestFile({ ...files, documentType: 'DRAWING', confirmed: false });

      const res = await api.get('/quotation-requests');

      expect(expectData(res, 200).items).toEqual([summaryOf(stored, { ...NO_DOCUMENTS, DRAWING: 1 })]);
    });

    it.each([
      ['por código', 'cot-101', [101]],
      ['por apellido del encargado, sin acentos', 'IBANEZ', [101]],
      ['por nombre del encargado, sin acentos', 'ramon', [202]],
      ['por fábrica', 'metalurgica andina', [101]],
      ['por número de pedido', 'np-9981', [202]],
      ['por descripción', 'TRANSMISION', [101]],
      ['sin coincidencias', 'inexistente', []],
    ])('busca %s', async (_name, search, numbers) => {
      const andina = await createFactory({ name: 'Metalúrgica Andina' });
      const sur = await createFactory({ name: 'Plásticos del Sur' });
      await createQuotationRequest({
        userId: api.userId,
        manager: await createManager({ factoryId: andina.id, name: 'Sofía', lastName: 'Ibáñez' }),
        number: 101,
        customerReference: 'OC-4512',
        description: 'Eje de transmisión',
      });
      await createQuotationRequest({
        userId: api.userId,
        manager: await createManager({ factoryId: sur.id, name: 'Ramón', lastName: 'Quiroga' }),
        number: 202,
        customerReference: 'NP-9981',
        description: 'Brida de acople',
      });

      const res = await api.get('/quotation-requests').query({ search });

      const body = expectData(res, 200);
      expect(body.items.map((item: { number: number }) => item.number)).toEqual(numbers);
      expect(body.total).toBe(numbers.length);
    });

    it.each([
      ['page', '0'],
      ['limit', '0'],
      ['limit', '101'],
      ['search', 'a'.repeat(121)],
    ])('rechaza un %s inválido (%s)', async (parameter, value) => {
      const res = await api.get('/quotation-requests').query({ [parameter]: value });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [detail(parameter)]);
    });
  });

  describe('GET /quotation-requests/{requestId}', () => {
    it('devuelve el recurso completo con su documentación', async () => {
      const { category, factory, manager, assignee, quotationRequest } = await aStoredRequest(9);
      const file = await createRequestFile({
        requestId: quotationRequest.id,
        userId: api.userId,
        documentType: 'REQUEST_PDF',
        fileName: 'Pedido 4512.pdf',
      });

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      expect(expectData(res, 200)).toEqual({
        id: quotationRequest.id,
        number: 9,
        code: 'COT-9',
        status: 'PENDING',
        requestDate: '2026-11-19',
        customerReference: '4512',
        description: 'Eje de transmisión',
        manager: {
          factoryId: String(factory.id),
          id: String(manager.id),
          firstName: 'Laura',
          lastName: 'Gómez',
          mail: manager.mail,
          phone: manager.phone,
          active: true,
        },
        factory: {
          id: String(factory.id),
          legalName: factory.name,
          code: factory.code,
          cuit: factory.cuit,
          categoryName: category.name,
          paymentTerms: factory.paymentTerms,
          active: true,
        },
        assignee: { id: assignee.id, firstName: 'Federico', lastName: 'Paz' },
        documents: [
          {
            id: file.id,
            type: 'REQUEST_PDF',
            category: 'TWO_D',
            fileName: 'Pedido 4512.pdf',
            extension: 'pdf',
            sizeBytes: 245760,
            status: 'PROCESSING',
            thumbnailUrl: null,
            hasPrintable: false,
            partId: null,
          },
        ],
        quotations: [],
        dismissal: null,
        createdAt: quotationRequest.createdAt.toISOString(),
      });
    });

    it('resume sus cotizaciones por número de orden, con su responsable', async () => {
      const { assignee, quotationRequest } = await aStoredRequest(12);
      const second = await createQuote({ quoteRequestId: quotationRequest.id, sequence: 2, userId: assignee.id });
      const first = await createQuote({
        quoteRequestId: quotationRequest.id,
        sequence: 1,
        userId: assignee.id,
        status: 'QUOTED',
      });

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const responsible = { id: assignee.id, firstName: 'Federico', lastName: 'Paz' };
      expect(expectData(res, 200).quotations).toEqual([
        {
          id: first.id,
          code: 'COT-12-1',
          status: 'QUOTED',
          responsible,
          itemCount: 0,
          currency: 'ARS',
          finalPrice: null,
          expiresAt: '2026-12-31',
        },
        {
          id: second.id,
          code: 'COT-12-2',
          status: 'DRAFT',
          responsible,
          itemCount: 0,
          currency: 'ARS',
          finalPrice: null,
          expiresAt: null,
        },
      ]);
    });

    it.each([
      ['999999', 404, 'Not Found', 'QUOTATION_REQUEST_NOT_FOUND'],
      ['abc', 400, 'Bad Request', 'INVALID_PATH_PARAMETER'],
    ])('con el identificador %s responde %i', async (requestId, status, errorName, code) => {
      const res = await api.get(`/quotation-requests/${requestId}`);

      expectErrorCode(res, status, errorName, code);
    });
  });

  describe('permisos de lectura', () => {
    it.each(ROLES_WITHOUT_ACCESS)('responde 403 con la sesión de %s en el listado y en el detalle', async (role) => {
      const { quotationRequest } = await aStoredRequest(4);

      const list = await others[role].get('/quotation-requests');
      const one = await others[role].get(`/quotation-requests/${quotationRequest.id}`);

      expectErrorCode(list, 403, 'Forbidden', 'FORBIDDEN');
      expectErrorCode(one, 403, 'Forbidden', 'FORBIDDEN');
    });
  });

  describe('autenticación', () => {
    it.each<['get' | 'post', string]>([
      ['post', '/quotation-requests'],
      ['get', '/quotation-requests'],
      ['get', '/quotation-requests/1'],
      ['get', '/quotation-assignees'],
      ['post', '/quotation-requests/1/documents'],
      ['post', `/quotation-requests/1/documents/${SOME_FILE_ID}/confirm`],
    ])('%s %s responde 401 sin token o con uno inválido', async (method, url) => {
      const before = await snapshotQuotingDb();

      const anonymous = await request(app.getHttpServer())[method](url);
      const invalid = await request(app.getHttpServer())[method](url).set('Authorization', 'Bearer no-es-un-token');

      expectErrorCode(anonymous, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expectErrorCode(invalid, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotingDb()).toEqual(before);
    });
  });
});
