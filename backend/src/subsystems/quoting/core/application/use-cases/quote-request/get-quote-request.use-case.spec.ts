import {
  FakeQuotationListReader,
  FakeRequestHistoryReader,
  FakeStaffDirectory,
} from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import type { QuotationListRecord } from '../../../domain/ports/quotation-list-reader.port';
import type { RequestHistoryRecord } from '../../../domain/ports/request-history-reader.port';
import { InMemoryQuoteRequestRepository } from '../../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { QuoteRequestAssembler } from '../../quote-request-assembler';
import { GetQuoteRequest } from './get-quote-request.use-case';
import {
  FakeAssigneeDirectory,
  FakeRequestDocuments,
  FakeRequesterDirectory,
  FixedClock,
  requestDocument,
  storedRequest,
} from '../test-support/quoting-fakes';

describe('GetQuoteRequest', () => {
  let requests: InMemoryQuoteRequestRepository;
  let assignees: FakeAssigneeDirectory;
  let quotations: FakeQuotationListReader;
  let history: FakeRequestHistoryReader;
  let useCase: GetQuoteRequest;

  beforeEach(() => {
    requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    const documents = new FakeRequestDocuments();
    documents.confirmed = [requestDocument({ id: 'a' }), requestDocument({ id: 'b', requestId: 2 })];
    assignees = new FakeAssigneeDirectory();
    const assembler = new QuoteRequestAssembler(new FakeRequesterDirectory(), assignees);
    quotations = new FakeQuotationListReader();
    history = new FakeRequestHistoryReader();
    useCase = new GetQuoteRequest(
      requests,
      assembler,
      documents,
      quotations,
      new FakeStaffDirectory(),
      history,
      new FixedClock(),
    );
  });

  it('devuelve la solicitud con su cliente, su asignado y sus documentos', async () => {
    const detail = await useCase.execute(1);

    expect([detail.factory.legalName, detail.manager.id, detail.assignee.id]).toEqual(['EDASA', 2, 3]);
    expect(detail.documents.map((document) => document.id)).toEqual(['a']);
  });

  it('muestra el asignado aunque ya no se pueda asignar', async () => {
    assignees.others = assignees.active;
    assignees.active = [];

    await expect(useCase.execute(1)).resolves.toMatchObject({ assignee: { id: 3 } });
  });

  it('resume sus cotizaciones con el nombre de su responsable', async () => {
    quotations.records = [
      quotationOf(1, { id: 10, code: 'COT-1-1', responsibleUserId: 7, itemCount: 0, finalPrice: null }),
      quotationOf(1, { id: 11, code: 'COT-1-2', responsibleUserId: 3, itemCount: 1, finalPrice: 218262 }),
      quotationOf(2, { id: 20, code: 'COT-2-1' }),
    ];

    const detail = await useCase.execute(1);

    expect(detail.quotations).toEqual([
      {
        id: 10,
        code: 'COT-1-1',
        status: 'DRAFT',
        responsible: { id: 7, firstName: 'Daniel', lastName: 'Castro' },
        itemCount: 0,
        currency: 'ARS',
        finalPrice: null,
        expiresAt: null,
      },
      {
        id: 11,
        code: 'COT-1-2',
        status: 'DRAFT',
        responsible: { id: 3, firstName: 'Federico', lastName: 'Paz' },
        itemCount: 1,
        currency: 'ARS',
        finalPrice: 218262,
        expiresAt: null,
      },
    ]);
  });

  it('rechaza una solicitud inexistente', async () => {
    await expect(useCase.execute(9)).rejects.toThrow(QuoteRequestNotFound);
  });

  describe('historial', () => {
    it('trae los cambios en el orden recibido, con quién los hizo y el sistema como actor del vencimiento', async () => {
      history.byRequest.set(1, [
        change({ from: null, to: 'PENDING', changedByUserId: 7 }),
        change({ quotationCode: 'COT-1-1', from: 'QUOTED', to: 'EXPIRED', changedByUserId: null }),
      ]);

      const detail = await useCase.execute(1);

      expect(detail.history).toEqual([
        {
          at: new Date('2026-11-02T13:10:00.000Z'),
          quotationCode: null,
          from: null,
          to: 'PENDING',
          actor: 'USER',
          user: { id: 7, firstName: 'Daniel', lastName: 'Castro' },
          reason: null,
        },
        {
          at: new Date('2026-11-02T13:10:00.000Z'),
          quotationCode: 'COT-1-1',
          from: 'QUOTED',
          to: 'EXPIRED',
          actor: 'SYSTEM',
          user: null,
          reason: null,
        },
      ]);
    });

    it('es una lista vacía si todavía no se registró ningún cambio', async () => {
      await expect(useCase.execute(1)).resolves.toMatchObject({ history: [] });
    });
  });

  describe('desestimación', () => {
    beforeEach(() => {
      requests.seed(storedRequest(5, 'DISMISSED'));
    });

    it('sale del último cambio de la solicitud a DISMISSED', async () => {
      history.byRequest.set(5, [
        change({ from: 'IN_QUOTATION', to: 'DISMISSED', changedByUserId: 3, reason: 'El cliente canceló el pedido' }),
      ]);

      const detail = await useCase.execute(5);

      expect(detail.dismissal).toEqual({
        at: new Date('2026-11-02T13:10:00.000Z'),
        reason: 'El cliente canceló el pedido',
        by: { id: 3, firstName: 'Federico', lastName: 'Paz' },
      });
    });

    it('no confunde un cambio a DISMISSED de otra cotización con el de la solicitud', async () => {
      history.byRequest.set(5, [
        change({ quotationCode: 'COT-5-1', from: 'DRAFT', to: 'DISMISSED', changedByUserId: 3 }),
      ]);

      await expect(useCase.execute(5)).resolves.toMatchObject({ dismissal: null });
    });

    it('es null si no hay un cambio hecho por un usuario: el historial puede estar vacío hasta que CU-62 lo escriba', async () => {
      await expect(useCase.execute(5)).resolves.toMatchObject({ dismissal: null });
    });

    it('es null en una solicitud que no está desestimada, aunque el historial tenga un cambio a DISMISSED', async () => {
      history.byRequest.set(1, [change({ from: 'PENDING', to: 'DISMISSED', changedByUserId: 3, reason: 'x' })]);

      await expect(useCase.execute(1)).resolves.toMatchObject({ dismissal: null });
    });
  });

  describe('aviso de ofertas vencidas', () => {
    beforeEach(() => {
      requests.seed(storedRequest(6, 'IN_QUOTATION'));
    });

    it('es true si todas las cotizaciones vencieron, también una QUOTED con fecha pasada (D-117)', async () => {
      quotations.records = [
        quotationOf(6, { id: 1, status: 'EXPIRED', expiresAt: '2026-11-10' }),
        quotationOf(6, { id: 2, status: 'QUOTED', expiresAt: '2026-11-19' }),
      ];

      await expect(useCase.execute(6)).resolves.toMatchObject({ expiredOffersWarning: true });
    });

    it('es false si alguna oferta sigue vigente (hoy es 2026-11-20)', async () => {
      quotations.records = [
        quotationOf(6, { id: 1, status: 'EXPIRED', expiresAt: '2026-11-10' }),
        quotationOf(6, { id: 2, status: 'QUOTED', expiresAt: '2026-11-20' }),
      ];

      await expect(useCase.execute(6)).resolves.toMatchObject({ expiredOffersWarning: false });
    });
  });
});

const change = (overrides: Partial<RequestHistoryRecord>): RequestHistoryRecord => ({
  at: new Date('2026-11-02T13:10:00.000Z'),
  quotationCode: null,
  from: null,
  to: 'PENDING',
  changedByUserId: 7,
  reason: null,
  ...overrides,
});

const quotationOf = (requestId: number, overrides: Partial<QuotationListRecord>): QuotationListRecord => ({
  id: 1,
  code: 'COT-1-1',
  status: 'DRAFT',
  request: { id: requestId, code: `COT-${requestId}`, requestDate: '2026-11-19', description: 'Eje' },
  managerFactoryId: 1,
  managerId: 2,
  responsibleUserId: 7,
  currency: 'ARS',
  itemCount: 0,
  finalPrice: null,
  expiresAt: null,
  ...overrides,
});
