import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createCategory } from '../../shared/factories/category.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createRequestFile } from '../../shared/factories/file.factory';
import { createManager } from '../../shared/factories/manager.factory';
import {
  clearStatusChanges,
  createDatedQuote,
  setQuoteRequestStatus,
} from '../../shared/factories/quotation-history.factory';
import {
  aQuotationRequestBody,
  clearQuotingTables,
  createAssignee,
  createQuotationRequest,
  snapshotQuotingDb,
} from '../../shared/factories/quotation-request.factory';
import type { QuotationStatusName } from '../../shared/factories/quotation.factory';
import { deleteTestUsers } from '../../shared/factories/user.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS, signInEachRole } from '../../shared/harness/roles';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

const NO_DOCUMENTS = { REQUEST_PDF: 0, DRAWING: 0, PATTERN_PHOTO: 0, MODEL_3D: 0 };
const SOME_FILE_ID = '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01';
const INTEGER_MESSAGE = 'Debe ser un número entero mayor o igual a 1.';

const ITEM_KEYS = [
  'assignee',
  'code',
  'customerReference',
  'description',
  'documentCounts',
  'expiredOffersWarning',
  'factory',
  'id',
  'manager',
  'number',
  'requestDate',
  'status',
];

describe('Consulta de solicitudes de cotización', () => {
  let app: INestApplication;
  let api: Api;
  let ec: Api;
  let others: Record<string, Api>;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }, CLOCK_OVERRIDE]);
    api = await signInAs(app, 'ERP');
    ec = await signInAs(app, 'EC');
    others = await signInEachRole(app, ROLES_WITHOUT_ACCESS);
  });

  afterAll(async () => {
    await clearStatusChanges();
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    storage.reset();
    await clearStatusChanges();
    await clearQuotingTables();
    await deleteTestUsers();
  });

  /** Una solicitud con todos los datos que muestra el listado. */
  async function aStoredRequest(number: number, requestDate = '2026-11-19', description = 'Eje de transmisión') {
    const category = await createCategory({ name: `Autopartes ${number}` });
    const factory = await createFactory({ name: `EDASA ${number}`, categoryId: category.id });
    const manager = await createManager({ factoryId: factory.id, name: 'Laura', lastName: 'Gómez' });
    const assignee = await createAssignee({ firstName: 'Federico', lastName: 'Paz' });
    const quotationRequest = await createQuotationRequest({
      userId: api.userId,
      manager,
      assigneeId: assignee.id,
      number,
      requestDate,
      customerReference: '4512',
      description,
    });

    return { category, factory, manager, assignee, quotationRequest };
  }

  type StoredRequest = Awaited<ReturnType<typeof aStoredRequest>>;

  function summaryOf(stored: StoredRequest, documentCounts: Record<string, number>, requestDate = '2026-11-19') {
    const { factory, manager, assignee, quotationRequest } = stored;
    return {
      id: quotationRequest.id,
      number: quotationRequest.number,
      code: `COT-${quotationRequest.number}`,
      status: 'PENDING',
      requestDate,
      customerReference: '4512',
      description: 'Eje de transmisión',
      manager: { factoryId: String(factory.id), id: String(manager.id), firstName: 'Laura', lastName: 'Gómez' },
      factory: { id: String(factory.id), legalName: factory.name, code: factory.code },
      assignee: { id: assignee.id, firstName: 'Federico', lastName: 'Paz' },
      documentCounts,
      expiredOffersWarning: false,
    };
  }

  describe('GET /quotation-requests', () => {
    it('ordena por fecha y número descendentes y cuenta los documentos por grupo', async () => {
      const oldest = await aStoredRequest(20, '2026-11-01');
      const middle = await aStoredRequest(5, '2026-11-10');
      const sameDayLow = await aStoredRequest(7, '2026-11-19');
      const sameDayHigh = await aStoredRequest(12, '2026-11-19');
      const files = { requestId: sameDayHigh.quotationRequest.id, userId: api.userId };
      await createRequestFile({ ...files, documentType: 'REQUEST_PDF' });
      await createRequestFile({ ...files, documentType: 'DRAWING' });
      await createRequestFile({ ...files, documentType: 'DRAWING' });
      await createRequestFile({ ...files, documentType: 'MODEL_3D', fileName: 'brida.step' });

      const res = await api.get('/quotation-requests');

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['items', 'limit', 'page', 'total']);
      expect(Object.keys(body.items[0]).sort()).toEqual(ITEM_KEYS);
      expect(body).toEqual({
        items: [
          summaryOf(sameDayHigh, { REQUEST_PDF: 1, DRAWING: 2, PATTERN_PHOTO: 0, MODEL_3D: 1 }),
          summaryOf(sameDayLow, NO_DOCUMENTS),
          summaryOf(middle, NO_DOCUMENTS, '2026-11-10'),
          summaryOf(oldest, NO_DOCUMENTS, '2026-11-01'),
        ],
        total: 4,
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

    it('responde una lista vacía, con página 1 y límite 20, si no hay solicitudes', async () => {
      const res = await api.get('/quotation-requests');

      expect(expectData(res, 200)).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    });

    it('la segunda página mantiene el orden y el filtro de búsqueda', async () => {
      await aStoredRequest(20, '2026-11-01');
      await aStoredRequest(5, '2026-11-10');
      await aStoredRequest(7, '2026-11-19');
      await aStoredRequest(12, '2026-11-19');
      await aStoredRequest(99, '2026-11-25', 'Brida de acople');
      await createQuotationRequest({
        userId: api.userId,
        number: 21,
        requestDate: '2026-11-01',
        description: 'Otro eje de transmisión',
      });

      // Con el filtro, el orden es 12, 7, 5, 21, 20: la segunda página de 3 son los dos últimos.
      const res = await api.get('/quotation-requests').query({ search: 'transmision', page: 2, limit: 3 });

      const body = expectData(res, 200);
      expect(body.items.map((item: { number: number }) => item.number)).toEqual([21, 20]);
      expect(body.total).toBe(5);
      expect(body.page).toBe(2);
      expect(body.limit).toBe(3);
    });
  });

  describe('GET /quotation-requests (filtros)', () => {
    async function seedForSearch() {
      const andina = await createFactory({ name: 'Metalúrgica Andina' });
      const sur = await createFactory({ name: 'Plásticos del Sur' });
      const aRequest = async (
        factoryId: number,
        name: string,
        lastName: string,
        number: number,
        customerReference: string,
        description: string,
      ) =>
        createQuotationRequest({
          userId: api.userId,
          manager: await createManager({ factoryId, name, lastName }),
          number,
          customerReference,
          description,
        });
      await aRequest(andina.id, 'Sofía', 'Ibáñez', 123, 'OC-4512', 'Eje de transmisión');
      await aRequest(sur.id, 'Ramón', 'Quiroga', 124, 'NP-9981', 'Brida de acople');
      await aRequest(sur.id, 'Laura', 'Gómez', 300, 'XX-1', 'Buje de bronce');
    }

    it.each([
      ['el código completo', 'COT-123', [123]],
      ['un código parcial', 'cot-12', [124, 123]],
      ['el número sin prefijo', '123', [123]],
      ['el apellido del encargado, sin acentos ni mayúsculas', 'IBANEZ', [123]],
      ['el nombre del encargado', 'ramon', [124]],
      ['el nombre y apellido juntos', 'Laura Gómez', [300]],
      ['el apellido solo, sin acentos', 'gomez', [300]],
      ['la fábrica', 'metalurgica andina', [123]],
      ['el número de pedido', 'np-9981', [124]],
      ['la descripción en mayúsculas', 'EJE', [123]],
      ['la descripción sin acentos', 'transmision', [123]],
      ['un texto sin coincidencias', 'inexistente', []],
    ])('busca por %s', async (_name, search, numbers) => {
      await seedForSearch();

      const res = await api.get('/quotation-requests').query({ search });

      const body = expectData(res, 200);
      expect(body.items.map((item: { number: number }) => item.number)).toEqual(numbers);
      expect(body.total).toBe(numbers.length);
    });

    it.each([[''], ['   ']])('ignora una búsqueda vacía (%j)', async (search) => {
      await seedForSearch();

      const res = await api.get('/quotation-requests').query({ search });

      const body = expectData(res, 200);
      expect(body.items.map((item: { number: number }) => item.number)).toEqual([300, 124, 123]);
      expect(body.total).toBe(3);
    });

    it('acepta limit 100 y una búsqueda de 120 caracteres', async () => {
      await seedForSearch();

      const res = await api.get('/quotation-requests').query({ limit: 100, search: 'a'.repeat(120) });

      expect(expectData(res, 200)).toEqual({ items: [], total: 0, page: 1, limit: 100 });
    });

    it('filtra por assigneeId y lo combina con la búsqueda', async () => {
      const first = await createAssignee({ firstName: 'Ana', lastName: 'Ríos' });
      const second = await createAssignee({ firstName: 'Beto', lastName: 'Sosa' });
      const manager = await createManager();
      const aRequest = (number: number, assigneeId: number, description: string) =>
        createQuotationRequest({ userId: api.userId, manager, assigneeId, number, description });
      await aRequest(1, first.id, 'Eje largo');
      await aRequest(2, first.id, 'Brida');
      await aRequest(3, second.id, 'Eje corto');

      const onlyAssignee = await api.get('/quotation-requests').query({ assigneeId: first.id });
      const combined = await api.get('/quotation-requests').query({ assigneeId: first.id, search: 'eje' });

      const numbersOf = (res: request.Response) =>
        expectData(res, 200).items.map((item: { number: number }) => item.number);
      expect(numbersOf(onlyAssignee)).toEqual([2, 1]);
      expect(expectData(onlyAssignee, 200).total).toBe(2);
      expect(numbersOf(combined)).toEqual([1]);
      expect(expectData(combined, 200).items[0].assignee).toEqual({
        id: first.id,
        firstName: 'Ana',
        lastName: 'Ríos',
      });
    });

    it.each([
      ['un id que no es de ningún usuario', null],
      ['el id de un usuario que no es Encargado de Cotización', ['AT']],
    ])('responde la lista vacía con %s', async (_name, roles) => {
      await aStoredRequest(1);
      const notAnAssignee = roles ? await createAssignee({ roles }) : { id: 999_999 };

      const res = await api.get('/quotation-requests').query({ assigneeId: notAnAssignee.id });

      expect(expectData(res, 200)).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    });
  });

  describe('GET /quotation-requests (aviso de ofertas vencidas)', () => {
    /** Una solicitud `IN_QUOTATION` con las cotizaciones dadas. La fecha del día es 2026-11-20. */
    async function inQuotation(number: number, quotes: Array<[QuotationStatusName, string | null]>) {
      const { quotationRequest } = await aStoredRequest(number);
      await setQuoteRequestStatus(quotationRequest.id, 'IN_QUOTATION', quotes.length);
      for (const [index, [status, expiresAt]] of quotes.entries()) {
        await createDatedQuote({
          quoteRequestId: quotationRequest.id,
          sequence: index + 1,
          userId: api.userId,
          status,
          expiresAt,
        });
      }
      return quotationRequest.id;
    }

    const warningOf = (res: request.Response, id: number) =>
      expectData(res, 200).items.find((item: { id: number }) => item.id === id).expiredOffersWarning;

    it('es true si todas las cotizaciones están vencidas, aunque hayan vencido ayer, para el ERP y para el EC', async () => {
      const expired = await inQuotation(1, [['EXPIRED', '2026-11-19']]);
      const expiredByDate = await inQuotation(2, [
        ['QUOTED', '2026-11-19'],
        ['EXPIRED', '2026-11-10'],
      ]);

      for (const session of [api, ec]) {
        const res = await session.get('/quotation-requests');

        expect(warningOf(res, expired)).toBe(true);
        expect(warningOf(res, expiredByDate)).toBe(true);
      }
    });

    it.each([
      ['con un borrador', [['DRAFT', null]]],
      ['con una cotización vigente que vence hoy', [['QUOTED', '2026-11-20']]],
      [
        'con una vencida y un borrador',
        [
          ['EXPIRED', '2026-11-10'],
          ['DRAFT', null],
        ],
      ],
      ['sin cotizaciones', []],
    ] as Array<[string, Array<[QuotationStatusName, string | null]>]>)('es false %s', async (_name, quotes) => {
      const id = await inQuotation(1, quotes);

      const res = await api.get('/quotation-requests');

      expect(warningOf(res, id)).toBe(false);
    });
  });

  describe('GET /quotation-requests (parámetros inválidos y permisos)', () => {
    it.each([
      ['page', '0', INTEGER_MESSAGE],
      ['page', 'abc', expect.any(String)],
      ['limit', '0', expect.any(String)],
      ['limit', '101', expect.any(String)],
      ['limit', 'abc', expect.any(String)],
      ['search', 'a'.repeat(121), 'Valor inválido'],
      ['assigneeId', '0', INTEGER_MESSAGE],
      ['assigneeId', 'abc', expect.any(String)],
    ])('rechaza %s=%s con 400 y no cambia la base', async (parameter, value, message) => {
      await aStoredRequest(1);
      const before = await snapshotQuotingDb();

      const res = await api.get('/quotation-requests').query({ [parameter]: value });

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field: parameter, message }]);
      expect(await snapshotQuotingDb()).toEqual(before);
    });

    it.each(ROLES_WITHOUT_ACCESS)('responde 403 con la sesión de %s', async (role) => {
      await aStoredRequest(4);

      const res = await others[role].get('/quotation-requests');

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
    });

    it('responde 403 al EC que intenta registrar una solicitud y no guarda nada', async () => {
      await aStoredRequest(4);
      const before = await snapshotQuotingDb();

      const res = await ec.post('/quotation-requests').send(aQuotationRequestBody());

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotingDb()).toEqual(before);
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
