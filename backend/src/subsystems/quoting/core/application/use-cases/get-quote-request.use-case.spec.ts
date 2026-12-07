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
  let useCase: GetQuoteRequest;

  beforeEach(() => {
    const requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    const documents = new FakeRequestDocuments();
    documents.confirmed = [requestDocument({ id: 'a' }), requestDocument({ id: 'b', requestId: 2 })];
    assignees = new FakeAssigneeDirectory();
    const assembler = new QuoteRequestAssembler(new FakeRequesterDirectory(), assignees);
    useCase = new GetQuoteRequest(requests, assembler, documents);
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

  it('rechaza una solicitud inexistente', async () => {
    await expect(useCase.execute(9)).rejects.toThrow(QuoteRequestNotFound);
  });
});
