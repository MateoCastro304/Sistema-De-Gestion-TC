import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createFile, FILE_STORAGE_OVERRIDE } from '../../shared/factories/file.factory';
import { createPart } from '../../shared/factories/part.factory';
import {
  clearStatusChanges,
  createDatedQuote,
  createQuoteStatusChange,
  createRequestStatusChange,
} from '../../shared/factories/quotation-history.factory';
import type { QuoteRequestStatusName } from '../../shared/factories/quotation.factory';
import { createItemRefs, createQuoteItem, ItemRefs } from '../../shared/factories/quote-item.factory';
import { createQuote, createQuoteRequest, snapshotQuotationState } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import {
  bindFailingRepositories,
  failingRepositoriesOverrides,
  FailingQuotationRepository,
  FailingQuoteRequestRepository,
} from '../../shared/fakes/failing-quoting-repositories.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const REQUEST_KEYS = [
  'assignee',
  'code',
  'createdAt',
  'customerReference',
  'description',
  'dismissal',
  'documents',
  'expiredOffersWarning',
  'factory',
  'history',
  'id',
  'manager',
  'number',
  'quotations',
  'requestDate',
  'status',
];

const REASON = 'El cliente canceló el pedido';
/** El instante del reloj fijo (`CLOCK_OVERRIDE`). */
const DISMISSED_AT = '2026-11-20T15:50:00.000Z';

const url = (requestId: number | string) => `/quotation-requests/${requestId}/dismissal`;

describe('Desestimación de una solicitud de cotización', () => {
  let app: INestApplication;
  let api: Api;
  let erp: Api;
  let refs: ItemRefs;
  const failingQuotations = new FailingQuotationRepository();
  const failingRequests = new FailingQuoteRequestRepository();

  beforeAll(async () => {
    app = await startTestApp([
      FILE_STORAGE_OVERRIDE,
      CLOCK_OVERRIDE,
      ...failingRepositoriesOverrides(failingQuotations, failingRequests),
    ]);
    bindFailingRepositories(app);
    api = await signInAs(app, 'EC');
    erp = await signInAs(app, 'ERP');
  });

  afterAll(async () => {
    await clearStatusChanges();
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    failingRequests.failingIds.clear();
    await clearStatusChanges();
    await clearQuotingTables();
    refs = await createItemRefs();
  });

  function aRequest(status: QuoteRequestStatusName = 'PENDING', lastQuoteSequence = 0) {
    return createQuoteRequest({ userId: api.userId, status, lastQuoteSequence });
  }

  /** El usuario de la sesión, como lo informa la API. */
  async function sessionUser() {
    const user = await getPrisma().user.findUniqueOrThrow({ where: { id: api.userId }, include: { employee: true } });
    return { id: user.id, firstName: user.employee.firstName, lastName: user.employee.lastName };
  }

  async function statusOfRequest(requestId: number): Promise<string> {
    const row = await getPrisma().quoteRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: { status: true },
    });
    return row.status.name;
  }

  async function snapshot() {
    return {
      ...(await snapshotQuotationState()),
      requestChanges: await getPrisma().quoteRequestStatusChange.findMany({ orderBy: { id: 'asc' } }),
      quoteChanges: await getPrisma().quoteStatusChange.findMany({ orderBy: { id: 'asc' } }),
    };
  }

  /** Solicitud en cotización con un borrador que tiene un ítem, una pieza propia y un archivo de esa pieza. */
  async function aRequestWithDraft() {
    const { factory, manager, quoteRequest } = await aRequest('IN_QUOTATION', 1);
    const draft = await createQuote({ quoteRequestId: quoteRequest.id, sequence: 1, userId: api.userId });
    const part = await createPart({ factoryId: factory.id, createdByUserId: api.userId, drawingNumber: 'P-OWN' });
    const file = await createFile({ quoteRequestId: quoteRequest.id, uploadedByUserId: api.userId, partId: part.id });
    const item = await createQuoteItem({ quoteId: draft.id, partId: part.id, refs, fileIds: [file.id] });
    return { factory, manager, quoteRequest, draft, part, file, item };
  }

  describe('POST /quotation-requests/{requestId}/dismissal', () => {
    describe('desestimación', () => {
      it('desestima una solicitud pendiente y registra fecha, motivo y el usuario de la sesión', async () => {
        const { quoteRequest } = await aRequest();
        const user = await sessionUser();

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        const body = expectData(res, 200);
        expect(Object.keys(body).sort()).toEqual(REQUEST_KEYS);
        expect(body.id).toBe(quoteRequest.id);
        expect(body.status).toBe('DISMISSED');
        expect(body.quotations).toEqual([]);
        expect(body.expiredOffersWarning).toBe(false);
        expect(body.dismissal).toEqual({ at: DISMISSED_AT, reason: REASON, by: user });
        expect(await statusOfRequest(quoteRequest.id)).toBe('DISMISSED');
        const changes = await getPrisma().quoteRequestStatusChange.findMany({
          where: { quoteRequestId: quoteRequest.id },
          include: { fromStatus: true, toStatus: true },
        });
        expect(changes).toHaveLength(1);
        expect(changes[0].fromStatus?.name).toBe('PENDING');
        expect(changes[0].toStatus.name).toBe('DISMISSED');
        expect(changes[0].changedByUserId).toBe(api.userId);
        expect(changes[0].reason).toBe(REASON);
        expect(changes[0].changedAt).toEqual(new Date(DISMISSED_AT));
      });

      it('elimina el borrador con sus ítems y conserva la cotización vencida sin cambios', async () => {
        const { quoteRequest, draft, item } = await aRequestWithDraft();
        await getPrisma().quoteRequest.update({ where: { id: quoteRequest.id }, data: { lastQuoteSequence: 2 } });
        const expired = await createDatedQuote({
          quoteRequestId: quoteRequest.id,
          sequence: 2,
          userId: api.userId,
          status: 'EXPIRED',
          expiresAt: '2026-11-13',
        });
        const expiredBefore = await getPrisma().quote.findUniqueOrThrow({ where: { id: expired.id } });

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        const body = expectData(res, 200);
        expect(body.status).toBe('DISMISSED');
        expect(body.quotations.map((quote: { code: string }) => quote.code)).toEqual([`COT-${quoteRequest.number}-2`]);
        expect(body.quotations[0].status).toBe('EXPIRED');
        expect(await getPrisma().quote.count({ where: { id: draft.id } })).toBe(0);
        expect(await getPrisma().quoteItem.count({ where: { id: item.id } })).toBe(0);
        expect(await getPrisma().quote.findUniqueOrThrow({ where: { id: expired.id } })).toEqual(expiredBefore);
        expect(await statusOfRequest(quoteRequest.id)).toBe('DISMISSED');
      });

      it('elimina la pieza que solo figuraba en el borrador y conserva la que está en otra cotización', async () => {
        const { factory, manager, quoteRequest, draft, part } = await aRequestWithDraft();
        const shared = await createPart({
          factoryId: factory.id,
          createdByUserId: api.userId,
          drawingNumber: 'P-SHARED',
        });
        await createQuoteItem({ quoteId: draft.id, partId: shared.id, refs });
        const other = await createQuoteRequest({
          userId: api.userId,
          status: 'IN_QUOTATION',
          lastQuoteSequence: 1,
          existing: { factoryId: factory.id, managerId: manager.id },
        });
        const otherQuote = await createQuote({
          quoteRequestId: other.quoteRequest.id,
          sequence: 1,
          userId: api.userId,
        });
        const keptItem = await createQuoteItem({ quoteId: otherQuote.id, partId: shared.id, refs });

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        expectData(res, 200);
        expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(0);
        expect(await getPrisma().part.count({ where: { id: shared.id } })).toBe(1);
        expect(await getPrisma().quoteItem.count({ where: { id: keptItem.id } })).toBe(1);
        expect(await getPrisma().quote.count({ where: { id: otherQuote.id } })).toBe(1);
        expect(await statusOfRequest(other.quoteRequest.id)).toBe('IN_QUOTATION');
      });

      it('conserva sin pieza los archivos de la pieza eliminada', async () => {
        const { quoteRequest, part, file } = await aRequestWithDraft();

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        expectData(res, 200);
        expect(await getPrisma().part.count({ where: { id: part.id } })).toBe(0);
        const stored = await getPrisma().file.findUniqueOrThrow({ where: { id: file.id } });
        expect(stored.partId).toBeNull();
        expect(stored.entityId).toBe(quoteRequest.id);
      });
    });

    describe('historial y detalle', () => {
      it('informa el cambio de estado con el usuario, la fecha y el motivo', async () => {
        const { quoteRequest } = await aRequest();
        await createRequestStatusChange({
          quoteRequestId: quoteRequest.id,
          from: null,
          to: 'PENDING',
          changedAt: '2026-11-02T13:10:00.000Z',
          changedByUserId: api.userId,
        });
        const user = await sessionUser();
        expectData(await api.post(url(quoteRequest.id)).send({ reason: REASON }), 200);

        const res = await api.get(`/quotation-requests/${quoteRequest.id}`);

        const body = expectData(res, 200);
        expect(body.history).toEqual([
          {
            at: '2026-11-02T13:10:00.000Z',
            quotationCode: null,
            from: null,
            to: 'PENDING',
            actor: 'USER',
            user,
            reason: null,
          },
          {
            at: DISMISSED_AT,
            quotationCode: null,
            from: 'PENDING',
            to: 'DISMISSED',
            actor: 'USER',
            user,
            reason: REASON,
          },
        ]);
      });

      it('no muestra los cambios del borrador eliminado y conserva los de la solicitud y la vencida', async () => {
        const { quoteRequest, draft } = await aRequestWithDraft();
        const expired = await createDatedQuote({
          quoteRequestId: quoteRequest.id,
          sequence: 2,
          userId: api.userId,
          status: 'EXPIRED',
          expiresAt: '2026-11-13',
        });
        await createRequestStatusChange({
          quoteRequestId: quoteRequest.id,
          from: 'PENDING',
          to: 'IN_QUOTATION',
          changedAt: '2026-11-03T13:00:00.000Z',
          changedByUserId: api.userId,
        });
        await createQuoteStatusChange({
          quoteId: draft.id,
          from: null,
          to: 'DRAFT',
          changedAt: '2026-11-03T13:00:00.000Z',
          changedByUserId: api.userId,
        });
        await createQuoteStatusChange({
          quoteId: expired.id,
          from: null,
          to: 'DRAFT',
          changedAt: '2026-11-04T13:00:00.000Z',
          changedByUserId: api.userId,
        });
        const user = await sessionUser();
        expectData(await api.post(url(quoteRequest.id)).send({ reason: REASON }), 200);

        const res = await api.get(`/quotation-requests/${quoteRequest.id}`);

        const body = expectData(res, 200);
        expect(body.history).toEqual([
          {
            at: '2026-11-03T13:00:00.000Z',
            quotationCode: null,
            from: 'PENDING',
            to: 'IN_QUOTATION',
            actor: 'USER',
            user,
            reason: null,
          },
          {
            at: '2026-11-04T13:00:00.000Z',
            quotationCode: `COT-${quoteRequest.number}-2`,
            from: null,
            to: 'DRAFT',
            actor: 'USER',
            user,
            reason: null,
          },
          {
            at: DISMISSED_AT,
            quotationCode: null,
            from: 'IN_QUOTATION',
            to: 'DISMISSED',
            actor: 'USER',
            user,
            reason: REASON,
          },
        ]);
        expect(await getPrisma().quoteStatusChange.count({ where: { quoteId: draft.id } })).toBe(0);
      });

      it('informa en la desestimación solo la fecha, el motivo y quién, sin los borradores eliminados', async () => {
        const { quoteRequest } = await aRequestWithDraft();
        const user = await sessionUser();
        expectData(await api.post(url(quoteRequest.id)).send({ reason: REASON }), 200);

        const res = await api.get(`/quotation-requests/${quoteRequest.id}`);

        const body = expectData(res, 200);
        expect(Object.keys(body).sort()).toEqual(REQUEST_KEYS);
        expect(body.status).toBe('DISMISSED');
        expect(body.quotations).toEqual([]);
        expect(body.dismissal).toEqual({ at: DISMISSED_AT, reason: REASON, by: user });
      });
    });

    describe('rechazos y atomicidad', () => {
      it('responde 409 con todas las cotizaciones vigentes que lo impiden, sin cambiar nada', async () => {
        const { quoteRequest } = await aRequestWithDraft();
        await getPrisma().quoteRequest.update({ where: { id: quoteRequest.id }, data: { lastQuoteSequence: 3 } });
        const first = await createDatedQuote({
          quoteRequestId: quoteRequest.id,
          sequence: 2,
          userId: api.userId,
          status: 'QUOTED',
          expiresAt: '2026-11-27',
        });
        const second = await createDatedQuote({
          quoteRequestId: quoteRequest.id,
          sequence: 3,
          userId: api.userId,
          status: 'QUOTED',
          expiresAt: '2026-11-20',
        });
        const before = await snapshot();

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        expectErrorCode(res, 409, 'Conflict', 'QUOTATION_REQUEST_NOT_DISMISSABLE');
        expect(Object.keys(res.body).sort()).toEqual([
          'blockingQuotations',
          'code',
          'error',
          'message',
          'path',
          'statusCode',
          'timestamp',
        ]);
        const blocking = [...res.body.blockingQuotations].sort((a, b) => a.id - b.id);
        expect(blocking).toEqual([
          { id: first.id, code: `COT-${quoteRequest.number}-2`, status: 'QUOTED', expiresAt: '2026-11-27' },
          { id: second.id, code: `COT-${quoteRequest.number}-3`, status: 'QUOTED', expiresAt: '2026-11-20' },
        ]);
        expect(await snapshot()).toEqual(before);
      });

      it('responde 500 y revierte todo si falla al registrar, y permite reintentar', async () => {
        const { quoteRequest, draft } = await aRequestWithDraft();
        await createQuoteStatusChange({
          quoteId: draft.id,
          from: null,
          to: 'DRAFT',
          changedAt: '2026-11-03T13:00:00.000Z',
          changedByUserId: api.userId,
        });
        const before = await snapshot();
        failingRequests.failingIds.add(quoteRequest.id);

        const res = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        expectErrorCode(res, 500, 'Internal Server Error', 'INTERNAL_SERVER_ERROR');
        expect(await snapshot()).toEqual(before);

        failingRequests.failingIds.clear();
        const retry = await api.post(url(quoteRequest.id)).send({ reason: REASON });

        expect(expectData(retry, 200).status).toBe('DISMISSED');
        expect(await getPrisma().quote.count({ where: { id: draft.id } })).toBe(0);
        expect(await statusOfRequest(quoteRequest.id)).toBe('DISMISSED');
      });

      it('responde 404 QUOTATION_REQUEST_NOT_FOUND si la solicitud no existe', async () => {
        await aRequestWithDraft();
        const before = await snapshot();

        const res = await api.post(url(999999999)).send({ reason: REASON });

        expectErrorCode(res, 404, 'Not Found', 'QUOTATION_REQUEST_NOT_FOUND');
        expect(await snapshot()).toEqual(before);
      });

      it('responde 400 INVALID_PATH_PARAMETER si el id no es un entero', async () => {
        await aRequestWithDraft();
        const before = await snapshot();

        const res = await api.post(url('abc')).send({ reason: REASON });

        expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
          { field: 'requestId', message: 'Debe ser un número entero válido.' },
        ]);
        expect(await snapshot()).toEqual(before);
      });

      it('valida el cuerpo antes de buscar la solicitud', async () => {
        await aRequestWithDraft();
        const before = await snapshot();

        const res = await api.post(url(999999999)).send({});

        expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [
          { field: 'reason', message: 'Ingresá el motivo de la desestimación' },
        ]);
        expect(await snapshot()).toEqual(before);
      });
    });

    describe('acceso', () => {
      it('responde 403 FORBIDDEN a un ERP, sin cambiar nada', async () => {
        const { quoteRequest } = await aRequestWithDraft();
        const before = await snapshot();

        const res = await erp.post(url(quoteRequest.id)).send({ reason: REASON });

        expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
        expect(await snapshot()).toEqual(before);
      });

      it('responde 401 UNAUTHENTICATED sin sesión, sin cambiar nada', async () => {
        const { quoteRequest } = await aRequestWithDraft();
        const before = await snapshot();

        const res = await request(app.getHttpServer()).post(url(quoteRequest.id)).send({ reason: REASON });

        expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
        expect(await snapshot()).toEqual(before);
      });

      it.each([
        { who: 'sin sesión', status: 401, error: 'Unauthorized', code: 'UNAUTHENTICATED' },
        { who: 'sin el rol EC', status: 403, error: 'Forbidden', code: 'FORBIDDEN' },
      ])('rechaza el acceso antes que un cuerpo inválido: $who', async ({ status, error, code }) => {
        const { quoteRequest } = await aRequestWithDraft();
        const before = await snapshot();
        const pending =
          status === 401 ? request(app.getHttpServer()).post(url(quoteRequest.id)) : erp.post(url(quoteRequest.id));

        const res = await pending.send({});

        expectErrorCode(res, status, error, code);
        expect(await snapshot()).toEqual(before);
      });
    });
  });
});
