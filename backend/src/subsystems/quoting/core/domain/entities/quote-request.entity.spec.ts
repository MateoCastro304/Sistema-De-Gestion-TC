import { AssigneeNotAvailable } from '../errors/assignee-not-available.error';
import { QuoteRequestClosed } from '../errors/quote-request-closed.error';
import { RequesterInactive } from '../errors/requester-inactive.error';
import { QuoteRequestDetails } from '../value-objects/quote-request-details.vo';
import { NewQuoteRequest, QuoteRequest, QuoteRequestStatus, Requester } from './quote-request.entity';

const details = QuoteRequestDetails.create({ requestDate: '2026-11-19', description: 'Eje' }, '2026-11-20');

const requester = (overrides: Partial<Requester> = {}): Requester => ({
  factoryId: 1,
  managerId: 2,
  factoryActive: true,
  managerActive: true,
  ...overrides,
});

const newRequest = (overrides: Partial<NewQuoteRequest> = {}): NewQuoteRequest => ({
  details,
  requester: requester(),
  assigneeId: 3,
  createdByUserId: 4,
  createdAt: new Date('2026-11-20T12:41:00.000Z'),
  ...overrides,
});

const stored = (status: QuoteRequestStatus): QuoteRequest =>
  QuoteRequest.reconstruct({
    id: 123,
    number: 123,
    status,
    details,
    factoryId: 1,
    managerId: 2,
    assigneeId: 3,
    createdByUserId: 4,
    createdAt: new Date('2026-11-20T12:41:00.000Z'),
  });

describe('QuoteRequest', () => {
  describe('create', () => {
    it('nace en PENDING, asignada y sin número', () => {
      const request = QuoteRequest.create(newRequest());

      expect(request.getStatus()).toBe('PENDING');
      expect(request.getAssigneeId()).toBe(3);
      expect(request.getNumber()).toBeNull();
      expect(request.getCode()).toBeNull();
    });

    it.each([{ managerActive: false }, { factoryActive: false }])(
      'rechaza un solicitante dado de baja (%p)',
      (inactive) => {
        const input = newRequest({ requester: requester(inactive) });

        expect(() => QuoteRequest.create(input)).toThrow(RequesterInactive);
      },
    );

    it('rechaza una asignación sin Encargado de Cotización activo', () => {
      expect(() => QuoteRequest.create(newRequest({ assigneeId: null }))).toThrow(AssigneeNotAvailable);
    });

    it('informa primero el solicitante dado de baja', () => {
      const input = newRequest({ requester: requester({ managerActive: false }), assigneeId: null });

      expect(() => QuoteRequest.create(input)).toThrow(RequesterInactive);
    });
  });

  describe('ensureAcceptsDocuments', () => {
    it.each<QuoteRequestStatus>(['PENDING', 'IN_QUOTATION'])('admite documentación en %s', (status) => {
      expect(() => stored(status).ensureAcceptsDocuments()).not.toThrow();
    });

    it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])('la rechaza en %s', (status) => {
      expect(() => stored(status).ensureAcceptsDocuments()).toThrow(QuoteRequestClosed);
    });
  });

  describe('getCode', () => {
    it('antepone COT- al número', () => {
      expect(stored('PENDING').getCode()).toBe('COT-123');
    });
  });
});
