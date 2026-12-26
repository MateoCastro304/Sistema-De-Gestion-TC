import { AssigneeNotAvailable } from '../errors/assignee-not-available.error';
import { QuoteRequestClosed } from '../errors/quote-request-closed.error';
import { RequesterInactive } from '../errors/requester-inactive.error';
import { QuoteRequestDetails } from '../value-objects/quote-request-details.vo';
import { StatusChange } from '../value-objects/status-change.vo';
import type { QuotationStatus } from './quotation.entity';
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

  describe('assertOpen()', () => {
    it.each<QuoteRequestStatus>(['PENDING', 'IN_QUOTATION'])('admite cotizaciones nuevas en %s', (status) => {
      expect(() => stored(status).assertOpen()).not.toThrow();
    });

    it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])('rechaza cotizaciones nuevas en %s (RN05)', (status) => {
      expect(() => stored(status).assertOpen()).toThrow(QuoteRequestClosed);
    });
  });

  describe('openQuotation()', () => {
    it('una solicitud pendiente pasa a estar en cotización (T2)', () => {
      const request = stored('PENDING');

      request.openQuotation();

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('una solicitud en cotización sigue en cotización (T3)', () => {
      const request = stored('IN_QUOTATION');

      request.openQuotation();

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('una solicitud cerrada no cambia de estado', () => {
      const request = stored('CONCLUDED');

      expect(() => request.openQuotation()).toThrow(QuoteRequestClosed);
      expect(request.getStatus()).toBe('CONCLUDED');
    });
  });

  describe('releaseQuotation()', () => {
    it('sin otras cotizaciones, vuelve a pendiente (T4)', () => {
      const request = stored('IN_QUOTATION');

      request.releaseQuotation(0);

      expect(request.getStatus()).toBe('PENDING');
    });

    it('con otras cotizaciones, sigue en cotización', () => {
      const request = stored('IN_QUOTATION');

      request.releaseQuotation(1);

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('no toca una solicitud cerrada', () => {
      const request = stored('CONCLUDED');

      request.releaseQuotation(0);

      expect(request.getStatus()).toBe('CONCLUDED');
    });
  });

  it('informa su número y la fábrica del encargado', () => {
    const request = stored('PENDING');

    expect(request.getNumber()).toBe(123);
    expect(request.getFactoryId()).toBe(1);
  });

  it('no tiene id hasta guardarse', () => {
    expect(() => QuoteRequest.create(newRequest()).getId()).toThrow();
  });

  describe('evaluateClosure()', () => {
    const at = new Date('2026-12-02T03:05:00.000Z');

    it.each<[string, QuotationStatus[]]>([
      ['una adjudicada en parte y otra vencida', ['PARTIALLY_AWARDED', 'EXPIRED']],
      ['una adjudicada y otra vencida', ['AWARDED', 'EXPIRED']],
    ])('pasa a concretada con todas en un estado final y %s, y devuelve el cambio del sistema', (_name, statuses) => {
      const request = stored('IN_QUOTATION');

      const change = request.evaluateClosure(statuses, at);

      expect(request.getStatus()).toBe('CONCLUDED');
      // Un milisegundo después del cambio de la cotización: en el historial va a continuación de su causa.
      const closedAt = new Date(at.getTime() + 1);
      expect(change).toEqual(StatusChange.bySystem<QuoteRequestStatus>('IN_QUOTATION', 'CONCLUDED', closedAt));
    });

    it('sigue en cotización si todas vencieron sin adjudicarse', () => {
      const request = stored('IN_QUOTATION');

      expect(request.evaluateClosure(['EXPIRED', 'EXPIRED'], at)).toBeNull();
      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it.each<QuotationStatus>(['QUOTED', 'DRAFT'])('sigue en cotización si le queda una %s', (open) => {
      const request = stored('IN_QUOTATION');

      expect(request.evaluateClosure(['PARTIALLY_AWARDED', 'EXPIRED', open], at)).toBeNull();
      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it.each<QuoteRequestStatus>(['DISMISSED', 'PENDING', 'CONCLUDED'])(
      'no cambia una solicitud %s aunque sus cotizaciones lo permitan',
      (status) => {
        const request = stored(status);

        expect(request.evaluateClosure(['AWARDED', 'EXPIRED'], at)).toBeNull();
        expect(request.getStatus()).toBe(status);
      },
    );
  });
});
