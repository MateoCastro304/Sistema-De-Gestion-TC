import {
  FakeQuotationListReader,
  FakeStaffDirectory,
} from '../../../infrastructure/persistence/in-memory/quoting-fakes';
import type { QuotationListRecord } from '../../domain/ports/quotation-list-reader.port';
import { InMemoryQuoteRequestRepository } from '../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { QuoteRequestNotFound } from '../../domain/errors/quote-request-not-found.error';
import { QuoteRequestAssembler } from '../quote-request-assembler';
import { GetQuoteRequest } from './get-quote-request.use-case';
import {
  FakeAssigneeDirectory,
  FakeRequestDocuments,
  FakeRequesterDirectory,
  requestDocument,
  storedRequest,
} from './test-support/quoting-fakes';

describe('GetQuoteRequest', () => {
  let assignees: FakeAssigneeDirectory;
  let quotations: FakeQuotationListReader;
  let useCase: GetQuoteRequest;

  beforeEach(() => {
    const requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    const documents = new FakeRequestDocuments();
    documents.confirmed = [requestDocument({ id: 'a' }), requestDocument({ id: 'b', requestId: 2 })];
    assignees = new FakeAssigneeDirectory();
    const assembler = new QuoteRequestAssembler(new FakeRequesterDirectory(), assignees);
    quotations = new FakeQuotationListReader();
    useCase = new GetQuoteRequest(requests, assembler, documents, quotations, new FakeStaffDirectory());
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
