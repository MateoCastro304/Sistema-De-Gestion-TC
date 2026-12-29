import { AssigneeNotAvailable } from '../errors/assignee-not-available.error';
import { QuoteRequestClosed } from '../errors/quote-request-closed.error';
import { QuoteRequestNotDismissable } from '../errors/quote-request-not-dismissable.error';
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
    const at = new Date('2026-12-05T12:00:00.000Z');

    it('una solicitud pendiente pasa a estar en cotización y devuelve el cambio de quien cotiza (T2)', () => {
      const request = stored('PENDING');

      const change = request.openQuotation(at, 7);

      expect(request.getStatus()).toBe('IN_QUOTATION');
      expect(change).toEqual(StatusChange.byUser('PENDING', 'IN_QUOTATION', at, 7));
    });

    it('una solicitud en cotización sigue en cotización, sin cambio (T3)', () => {
      const request = stored('IN_QUOTATION');

      expect(request.openQuotation(at, 7)).toBeNull();
      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('una solicitud cerrada no cambia de estado', () => {
      const request = stored('CONCLUDED');

      expect(() => request.openQuotation(at, 7)).toThrow(QuoteRequestClosed);
      expect(request.getStatus()).toBe('CONCLUDED');
    });
  });

  describe('releaseQuotation()', () => {
    const at = new Date('2026-12-05T12:00:00.000Z');

    it('sin otras cotizaciones, vuelve a pendiente por quien la eliminó (T4)', () => {
      const request = stored('IN_QUOTATION');

      const change = request.releaseQuotation([], at, 7);

      expect(request.getStatus()).toBe('PENDING');
      expect(change).toEqual(StatusChange.byUser('IN_QUOTATION', 'PENDING', at, 7));
    });

    it('con otras cotizaciones sin cerrar, sigue en cotización', () => {
      const request = stored('IN_QUOTATION');

      expect(request.releaseQuotation(['AWARDED', 'DRAFT'], at, 7)).toBeNull();
      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('si las que quedan están cerradas y alguna adjudicada, pasa a concretada por el sistema (T5)', () => {
      const request = stored('IN_QUOTATION');

      const change = request.releaseQuotation(['AWARDED', 'EXPIRED'], at, 7);

      expect(request.getStatus()).toBe('CONCLUDED');
      expect(change?.isBySystem()).toBe(true);
    });

    it('no toca una solicitud cerrada', () => {
      const request = stored('CONCLUDED');

      expect(request.releaseQuotation([], at, 7)).toBeNull();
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

  describe('dismiss()', () => {
    const at = new Date('2026-11-20T15:00:00.000Z');
    const today = '2026-11-20';
    const quotation = (sequence: number, status: QuotationStatus, expiresAt: string | null = null) => ({
      id: 30 + sequence,
      sequence,
      status,
      expiresAt,
    });
    const dismiss = (request: QuoteRequest, quotations: ReturnType<typeof quotation>[]) =>
      request.dismiss({ quotations, today, reason: 'El cliente canceló el pedido', at, userId: 7 });
    const rejection = (quotations: ReturnType<typeof quotation>[]): QuoteRequestNotDismissable => {
      const request = stored('IN_QUOTATION');
      try {
        dismiss(request, quotations);
      } catch (error) {
        expect(request.getStatus()).toBe('IN_QUOTATION');
        return error as QuoteRequestNotDismissable;
      }
      throw new Error('Se esperaba el rechazo');
    };

    it.each<QuoteRequestStatus>(['PENDING', 'IN_QUOTATION'])(
      'desestima una solicitud %s y devuelve el cambio con el usuario y el motivo',
      (status) => {
        const request = stored(status);

        const change = dismiss(request, []);

        expect(request.getStatus()).toBe('DISMISSED');
        expect(change).toEqual(
          StatusChange.byUser<QuoteRequestStatus>(status, 'DISMISSED', at, 7, 'El cliente canceló el pedido'),
        );
      },
    );

    it('rechaza con una adjudicada y una vigente: informa las dos con el mensaje de adjudicadas', () => {
      const error = rejection([quotation(1, 'AWARDED'), quotation(2, 'QUOTED', '2026-11-27')]);

      expect(error).toBeInstanceOf(QuoteRequestNotDismissable);
      expect(error.blockingQuotations).toEqual([
        { id: 31, code: 'COT-123-1', status: 'AWARDED', expiresAt: null },
        { id: 32, code: 'COT-123-2', status: 'QUOTED', expiresAt: '2026-11-27' },
      ]);
      expect(error.message).toBe(
        'La solicitud COT-123 tiene cotizaciones adjudicadas: el cliente aprobó un trabajo, así que no terminó sin ' +
          'trabajo. Se cierra como Concretada cuando todas sus cotizaciones lleguen a un estado final.',
      );
    });

    it('rechaza con una adjudicada en parte', () => {
      expect(rejection([quotation(1, 'PARTIALLY_AWARDED')]).message).toContain('adjudicadas');
    });

    it('rechaza con una adjudicada aunque quede un borrador, que no figura entre las que bloquean', () => {
      const error = rejection([quotation(1, 'AWARDED'), quotation(2, 'DRAFT')]);

      expect(error.blockingQuotations.map((blocking) => blocking.code)).toEqual(['COT-123-1']);
    });

    it('rechaza con una cotizada que vence hoy y dice que son vigentes', () => {
      const error = rejection([quotation(1, 'QUOTED', today)]);

      expect(error.message).toBe('La solicitud COT-123 tiene cotizaciones vigentes: se podrá cerrar cuando venzan.');
    });

    it('desestima si todas vencieron', () => {
      const request = stored('IN_QUOTATION');

      dismiss(request, [quotation(1, 'EXPIRED', '2026-11-01'), quotation(2, 'EXPIRED', '2026-11-02')]);

      expect(request.getStatus()).toBe('DISMISSED');
    });

    it('desestima con una cotizada vencida por fecha que el control diario todavía no marcó', () => {
      const request = stored('IN_QUOTATION');

      dismiss(request, [quotation(1, 'QUOTED', '2026-11-19')]);

      expect(request.getStatus()).toBe('DISMISSED');
    });

    it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])(
      'rechaza por cerrada una solicitud %s, antes de mirar sus cotizaciones',
      (status) => {
        expect(() => dismiss(stored(status), [quotation(1, 'AWARDED')])).toThrow(QuoteRequestClosed);
      },
    );
  });
});
