import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData, expectNoContent } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { createCategory } from '../../shared/factories/category.factory';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createFactory } from '../../shared/factories/factory.factory';
import { createRequestFile } from '../../shared/factories/file.factory';
import { createManager } from '../../shared/factories/manager.factory';
import {
  clearStatusChanges,
  createDatedQuote,
  createQuoteStatusChange,
  createRequestStatusChange,
  setQuoteRequestStatus,
} from '../../shared/factories/quotation-history.factory';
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
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const DETAIL_KEYS = [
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

describe('Detalle de una solicitud de cotización', () => {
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

  /** Una solicitud con todos los datos que muestra el detalle. */
  async function aStoredRequest(number: number, customerReference: string | null = '4512') {
    const category = await createCategory({ name: `Autopartes ${number}` });
    const factory = await createFactory({ name: `EDASA ${number}`, categoryId: category.id });
    const manager = await createManager({ factoryId: factory.id, name: 'Laura', lastName: 'Gómez' });
    const assignee = await createAssignee({ firstName: 'Federico', lastName: 'Paz' });
    const quotationRequest = await createQuotationRequest({
      userId: api.userId,
      manager,
      assigneeId: assignee.id,
      number,
      customerReference,
      description: 'Eje de transmisión',
    });

    return { category, factory, manager, assignee, quotationRequest };
  }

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

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(DETAIL_KEYS);
      expect(body).toEqual({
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
        expiredOffersWarning: false,
        history: [],
        createdAt: quotationRequest.createdAt.toISOString(),
      });
    });

    it('trae los archivos de los cuatro grupos', async () => {
      const { quotationRequest } = await aStoredRequest(10);
      const files = { requestId: quotationRequest.id, userId: api.userId };
      const pdf = await createRequestFile({ ...files, documentType: 'REQUEST_PDF', fileName: 'pedido.pdf' });
      const drawing = await createRequestFile({ ...files, documentType: 'DRAWING', fileName: 'plano.pdf' });
      const photo = await createRequestFile({ ...files, documentType: 'PATTERN_PHOTO', fileName: 'pieza.jpg' });
      const model = await createRequestFile({ ...files, documentType: 'MODEL_3D', fileName: 'brida.step' });
      await createRequestFile({ ...files, documentType: 'DRAWING', confirmed: false });

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const documents: Array<{ id: string; type: string; category: string }> = expectData(res, 200).documents;
      expect(documents).toHaveLength(4);
      expect(Object.fromEntries(documents.map((document) => [document.type, document.id]))).toEqual({
        REQUEST_PDF: pdf.id,
        DRAWING: drawing.id,
        PATTERN_PHOTO: photo.id,
        MODEL_3D: model.id,
      });
      // La categoría sale de la extensión (FileCategory).
      expect(Object.fromEntries(documents.map((document) => [document.type, document.category]))).toEqual({
        REQUEST_PDF: 'TWO_D',
        DRAWING: 'TWO_D',
        PATTERN_PHOTO: 'IMAGE',
        MODEL_3D: 'THREE_D',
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

    it('responde con valores vacíos si no tiene pedido, archivos ni cotizaciones', async () => {
      const { quotationRequest } = await aStoredRequest(13, null);

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const body = expectData(res, 200);
      expect(body.customerReference).toBeNull();
      expect(body.documents).toEqual([]);
      expect(body.quotations).toEqual([]);
      expect(body.dismissal).toBeNull();
    });

    it('una solicitud concretada no trae desestimación', async () => {
      const { quotationRequest } = await aStoredRequest(14);
      await setQuoteRequestStatus(quotationRequest.id, 'CONCLUDED');

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const body = expectData(res, 200);
      expect(body.status).toBe('CONCLUDED');
      expect(body.dismissal).toBeNull();
    });
  });

  describe('GET /quotation-requests/{requestId} (desestimación e historial)', () => {
    it('una solicitud desestimada trae la fecha, el motivo y quién la desestimó, sin los borradores eliminados', async () => {
      const { assignee, quotationRequest } = await aStoredRequest(15);
      await setQuoteRequestStatus(quotationRequest.id, 'DISMISSED');
      await createRequestStatusChange({
        quoteRequestId: quotationRequest.id,
        from: 'IN_QUOTATION',
        to: 'DISMISSED',
        changedAt: '2026-11-20T14:40:00.000Z',
        changedByUserId: assignee.id,
        reason: 'El cliente canceló el pedido',
      });

      const res = await ec.get(`/quotation-requests/${quotationRequest.id}`);

      const body = expectData(res, 200);
      expect(body.status).toBe('DISMISSED');
      expect(body.dismissal).toEqual({
        at: '2026-11-20T14:40:00.000Z',
        reason: 'El cliente canceló el pedido',
        by: { id: assignee.id, firstName: 'Federico', lastName: 'Paz' },
      });
    });

    it('arma el historial del más antiguo al más reciente, con el sistema como actor del vencimiento', async () => {
      const { assignee, quotationRequest } = await aStoredRequest(115);
      const clerk = await createAssignee({ firstName: 'Mónica', lastName: 'Ríos' });
      await setQuoteRequestStatus(quotationRequest.id, 'IN_QUOTATION', 1);
      const quote = await createDatedQuote({
        quoteRequestId: quotationRequest.id,
        sequence: 1,
        userId: assignee.id,
        status: 'EXPIRED',
        expiresAt: '2026-11-13',
      });
      // Se siembran desordenadas a propósito: el orden lo pone la consulta.
      await createQuoteStatusChange({
        quoteId: quote.id,
        from: 'QUOTED',
        to: 'EXPIRED',
        changedAt: '2026-11-14T03:05:00.000Z',
        changedByUserId: null,
      });
      await createRequestStatusChange({
        quoteRequestId: quotationRequest.id,
        from: 'PENDING',
        to: 'IN_QUOTATION',
        changedAt: '2026-11-03T13:00:00.000Z',
        changedByUserId: assignee.id,
      });
      await createQuoteStatusChange({
        quoteId: quote.id,
        from: 'DRAFT',
        to: 'QUOTED',
        changedAt: '2026-11-05T15:20:00.000Z',
        changedByUserId: assignee.id,
      });
      await createRequestStatusChange({
        quoteRequestId: quotationRequest.id,
        from: null,
        to: 'PENDING',
        changedAt: '2026-11-02T13:10:00.000Z',
        changedByUserId: clerk.id,
      });
      await createQuoteStatusChange({
        quoteId: quote.id,
        from: null,
        to: 'DRAFT',
        changedAt: '2026-11-04T13:00:00.000Z',
        changedByUserId: assignee.id,
      });

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const federico = { id: assignee.id, firstName: 'Federico', lastName: 'Paz' };
      const monica = { id: clerk.id, firstName: 'Mónica', lastName: 'Ríos' };
      const code = 'COT-115-1';
      expect(expectData(res, 200).history).toEqual([
        {
          at: '2026-11-02T13:10:00.000Z',
          quotationCode: null,
          from: null,
          to: 'PENDING',
          actor: 'USER',
          user: monica,
          reason: null,
        },
        {
          at: '2026-11-03T13:00:00.000Z',
          quotationCode: null,
          from: 'PENDING',
          to: 'IN_QUOTATION',
          actor: 'USER',
          user: federico,
          reason: null,
        },
        {
          at: '2026-11-04T13:00:00.000Z',
          quotationCode: code,
          from: null,
          to: 'DRAFT',
          actor: 'USER',
          user: federico,
          reason: null,
        },
        {
          at: '2026-11-05T15:20:00.000Z',
          quotationCode: code,
          from: 'DRAFT',
          to: 'QUOTED',
          actor: 'USER',
          user: federico,
          reason: null,
        },
        {
          at: '2026-11-14T03:05:00.000Z',
          quotationCode: code,
          from: 'QUOTED',
          to: 'EXPIRED',
          actor: 'SYSTEM',
          user: null,
          reason: null,
        },
      ]);
    });

    it('no muestra en el historial los cambios de un borrador eliminado', async () => {
      const { assignee, quotationRequest } = await aStoredRequest(16);
      await setQuoteRequestStatus(quotationRequest.id, 'IN_QUOTATION', 1);
      const draft = await createDatedQuote({
        quoteRequestId: quotationRequest.id,
        sequence: 1,
        userId: assignee.id,
        status: 'DRAFT',
        expiresAt: null,
      });
      await createRequestStatusChange({
        quoteRequestId: quotationRequest.id,
        from: null,
        to: 'PENDING',
        changedAt: '2026-11-02T13:10:00.000Z',
        changedByUserId: assignee.id,
      });
      await createQuoteStatusChange({
        quoteId: draft.id,
        from: null,
        to: 'DRAFT',
        changedAt: '2026-11-04T13:00:00.000Z',
        changedByUserId: assignee.id,
      });
      // DELETE /quotations/{quotationId}: rol EC. La solicitud vuelve a PENDING, pero ese cambio
      // todavía no se escribe en su historial, así que quedan solo las filas sembradas.
      expectNoContent(await ec.delete(`/quotations/${draft.id}`));

      const res = await api.get(`/quotation-requests/${quotationRequest.id}`);

      const history: Array<{ quotationCode: string | null }> = expectData(res, 200).history;
      expect(history).toHaveLength(1);
      expect(history[0].quotationCode).toBeNull();
    });

    it('muestra los datos vigentes del encargado y de la fábrica, no los del registro', async () => {
      const { factory, manager, quotationRequest } = await aStoredRequest(17);
      await getPrisma().customer.update({
        where: { factoryId_id: { factoryId: factory.id, id: manager.id } },
        data: {
          name: 'Lucía',
          lastName: 'Ferreyra',
          mail: 'lucia.ferreyra@edasa.test',
          phone: '+54 9 351 555-9999',
          isActive: false,
          deactivatedAt: new Date(),
        },
      });
      await getPrisma().factory.update({
        where: { id: factory.id },
        data: { name: 'EDASA Nueva', paymentTerms: 'Contado' },
      });

      const res = await ec.get(`/quotation-requests/${quotationRequest.id}`);

      const body = expectData(res, 200);
      expect(body.manager).toEqual({
        factoryId: String(factory.id),
        id: String(manager.id),
        firstName: 'Lucía',
        lastName: 'Ferreyra',
        mail: 'lucia.ferreyra@edasa.test',
        phone: '+54 9 351 555-9999',
        active: false,
      });
      expect(body.factory.legalName).toBe('EDASA Nueva');
      expect(body.factory.paymentTerms).toBe('Contado');
    });

    it('el aviso de ofertas vencidas es el mismo en el detalle y en el listado, para el ERP y para el EC', async () => {
      const { assignee, quotationRequest } = await aStoredRequest(18);
      await setQuoteRequestStatus(quotationRequest.id, 'IN_QUOTATION', 1);
      await createDatedQuote({
        quoteRequestId: quotationRequest.id,
        sequence: 1,
        userId: assignee.id,
        status: 'QUOTED',
        expiresAt: '2026-11-19',
      });

      for (const session of [api, ec]) {
        const detail = await session.get(`/quotation-requests/${quotationRequest.id}`);
        const list = await session.get('/quotation-requests');

        expect(expectData(detail, 200).expiredOffersWarning).toBe(true);
        expect(
          expectData(list, 200).items.find((item: { id: number }) => item.id === quotationRequest.id)
            .expiredOffersWarning,
        ).toBe(true);
      }
    });
  });

  describe('GET /quotation-requests/{requestId} (errores y permisos)', () => {
    it.each([
      ['999999', 404, 'Not Found', 'QUOTATION_REQUEST_NOT_FOUND', undefined],
      [
        'abc',
        400,
        'Bad Request',
        'INVALID_PATH_PARAMETER',
        [{ field: 'requestId', message: 'Debe ser un número entero válido.' }],
      ],
    ])(
      'con el identificador %s responde %i y no cambia la base',
      async (requestId, status, errorName, code, details) => {
        await aStoredRequest(1);
        const before = await snapshotQuotingDb();

        const res = await api.get(`/quotation-requests/${requestId}`);

        expectErrorCode(res, status, errorName, code, details);
        expect(await snapshotQuotingDb()).toEqual(before);
      },
    );

    it.each(ROLES_WITHOUT_ACCESS)('responde 403 con la sesión de %s', async (role) => {
      const { quotationRequest } = await aStoredRequest(4);

      const res = await others[role].get(`/quotation-requests/${quotationRequest.id}`);

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
    });
  });
});
