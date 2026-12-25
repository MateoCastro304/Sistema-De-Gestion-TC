import { InMemoryQuoteRequestRepository } from '../../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { FakeRequestOffersReader } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import type { QuoteRequestSnapshot } from '../../../domain/entities/quote-request.entity';
import { QuoteRequestDetails } from '../../../domain/value-objects/quote-request-details.vo';
import { QuoteRequestAssembler } from '../../quote-request-assembler';
import { ListQuoteRequests } from './list-quote-requests.use-case';
import {
  FakeAssigneeDirectory,
  FakeRequestDocuments,
  FakeRequesterDirectory,
  FixedClock,
  requestDocument,
  storedRequest,
} from '../test-support/quoting-fakes';

const dated = (snapshot: QuoteRequestSnapshot, requestDate: string): QuoteRequestSnapshot => ({
  ...snapshot,
  details: QuoteRequestDetails.reconstruct({
    requestDate,
    customerReference: snapshot.details.getCustomerReference(),
    description: snapshot.details.getDescription(),
  }),
});

describe('ListQuoteRequests', () => {
  let useCase: ListQuoteRequests;
  let requests: InMemoryQuoteRequestRepository;
  let requesters: FakeRequesterDirectory;
  let offers: FakeRequestOffersReader;
  let assignees: FakeAssigneeDirectory;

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
    offers = new FakeRequestOffersReader();
    assignees = new FakeAssigneeDirectory();
    const assembler = new QuoteRequestAssembler(requesters, assignees);
    useCase = new ListQuoteRequests(requests, assembler, documents, requesters, offers, new FixedClock());
  });

  it('ordena de la más reciente a la más antigua y cuenta los documentos por grupo', async () => {
    const page = await useCase.execute({ page: 1, limit: 20 });

    expect(page.items.map((item) => item.request.getId())).toEqual([2, 1]);
    expect(page.items[1].documentCounts).toEqual({ REQUEST_PDF: 1, DRAWING: 2, PATTERN_PHOTO: 0, MODEL_3D: 0 });
    expect([page.total, page.page, page.limit]).toEqual([2, 1, 20]);
  });

  it('ordena por fecha de solicitud y, a igual fecha, por número, descendentes', async () => {
    requests.seed(dated(storedRequest(3), '2026-11-01'));
    requests.seed(dated(storedRequest(4), '2026-11-25'));

    const page = await useCase.execute({ page: 1, limit: 20 });

    expect(page.items.map((item) => item.request.getId())).toEqual([4, 2, 1, 3]);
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

  describe('filtro por asignado', () => {
    beforeEach(() => {
      assignees.active.push({ id: 8, firstName: 'Mónica', lastName: 'Ríos' });
      requests.seed({ ...storedRequest(3), assigneeId: 8 });
    });

    it('trae solo las solicitudes asignadas a ese usuario', async () => {
      const page = await useCase.execute({ page: 1, limit: 20, assigneeId: 8 });

      expect(page.items.map((item) => item.request.getId())).toEqual([3]);
      expect(page.total).toBe(1);
    });

    it('responde una lista vacía si el usuario no tiene solicitudes asignadas', async () => {
      const page = await useCase.execute({ page: 1, limit: 20, assigneeId: 99 });

      expect(page).toMatchObject({ items: [], total: 0 });
    });
  });

  describe('aviso de ofertas vencidas', () => {
    it('lo calcula por solicitud con la fecha del día, sin mezclar las cotizaciones de otra', async () => {
      requests.seed(storedRequest(3, 'IN_QUOTATION'));
      requests.seed(storedRequest(4, 'IN_QUOTATION'));
      // Hoy es 2026-11-20: la 3 tiene todo vencido (una por fecha, D-117) y la 4, una oferta vigente.
      offers.offers = [
        { requestId: 3, status: 'EXPIRED', expiresAt: '2026-11-10' },
        { requestId: 3, status: 'QUOTED', expiresAt: '2026-11-19' },
        { requestId: 4, status: 'EXPIRED', expiresAt: '2026-11-10' },
        { requestId: 4, status: 'QUOTED', expiresAt: '2026-11-20' },
      ];

      const page = await useCase.execute({ page: 1, limit: 20 });

      const warnings = Object.fromEntries(page.items.map((item) => [item.request.getId(), item.expiredOffersWarning]));
      expect(warnings).toEqual({ 1: false, 2: false, 3: true, 4: false });
    });

    it('no avisa en una solicitud que no está en cotización', async () => {
      offers.offers = [{ requestId: 1, status: 'EXPIRED', expiresAt: '2026-11-10' }];

      const page = await useCase.execute({ page: 1, limit: 20 });

      expect(page.items.every((item) => !item.expiredOffersWarning)).toBe(true);
    });
  });
});
