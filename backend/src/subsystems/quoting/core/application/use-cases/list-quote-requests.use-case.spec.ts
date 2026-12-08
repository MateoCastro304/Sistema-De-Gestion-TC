import { InMemoryQuoteRequestRepository } from '../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { QuoteRequestAssembler } from '../quote-request-assembler';
import { ListQuoteRequests } from './list-quote-requests.use-case';
import {
  FakeAssigneeDirectory,
  FakeRequestDocuments,
  FakeRequesterDirectory,
  requestDocument,
  storedRequest,
} from './test-support/quoting-fakes';

describe('ListQuoteRequests', () => {
  let useCase: ListQuoteRequests;
  let requests: InMemoryQuoteRequestRepository;
  let requesters: FakeRequesterDirectory;

  beforeEach(() => {
    requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    requests.seed(storedRequest(2, 'PENDING', 'Camisa de bomba'));
    const documents = new FakeRequestDocuments();
    documents.confirmed = [
      requestDocument({ id: 'a', type: 'REQUEST_PDF' }),
      requestDocument({ id: 'b' }),
      requestDocument({ id: 'c' }),
    ];
    requesters = new FakeRequesterDirectory();
    const assembler = new QuoteRequestAssembler(requesters, new FakeAssigneeDirectory());
    useCase = new ListQuoteRequests(requests, assembler, documents, requesters);
  });

  it('ordena por número descendente y cuenta los documentos por grupo', async () => {
    const page = await useCase.execute({ page: 1, limit: 20 });

    expect(page.items.map((item) => item.request.getId())).toEqual([2, 1]);
    expect(page.items[1].documentCounts).toEqual({ REQUEST_PDF: 1, DRAWING: 2, PATTERN_PHOTO: 0, MODEL_3D: 0 });
    expect([page.total, page.page, page.limit]).toEqual([2, 1, 20]);
  });

  it('pasa la búsqueda y la paginación al repositorio', async () => {
    await expect(useCase.execute({ page: 1, limit: 20, search: 'camisa' })).resolves.toMatchObject({ total: 1 });
    await expect(useCase.execute({ page: 3, limit: 1 })).resolves.toMatchObject({ items: [], total: 2 });
  });

  it('suma las solicitudes de los encargados que coinciden, sin repetir y en orden', async () => {
    requests.seed({ ...storedRequest(3, 'PENDING', 'Buje'), factoryId: 5, managerId: 1 });
    requests.seed({ ...storedRequest(4, 'PENDING', 'Brida'), factoryId: 5, managerId: 2 });
    // La 3 coincide por su encargado y la 2 por su descripción.
    requesters.matching = [{ factoryId: 5, managerId: 1 }];

    const page = await useCase.execute({ page: 1, limit: 20, search: 'camisa' });

    expect(page.items.map((item) => item.request.getId())).toEqual([3, 2]);
    expect(page.total).toBe(2);
    expect(requesters.searches).toEqual(['camisa']);
  });

  it.each([undefined, '', '   '])('no busca encargados si el texto es %j', async (search) => {
    await useCase.execute({ page: 1, limit: 20, search });

    expect(requesters.searches).toEqual([]);
  });
});
