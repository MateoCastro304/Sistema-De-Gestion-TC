import type { QuoteRequestDetail } from '../../core/application/use-cases/quote-request/get-quote-request.use-case';
import { QuoteRequest } from '../../core/domain/entities/quote-request.entity';
import { QuoteRequestDetails } from '../../core/domain/value-objects/quote-request-details.vo';
import { QuoteRequestDetailResponse } from './quote-request-detail.response';

const request = QuoteRequest.reconstruct({
  id: 123,
  number: 120,
  status: 'DISMISSED',
  details: QuoteRequestDetails.reconstruct({
    requestDate: '2026-11-19',
    customerReference: '4512',
    description: 'Eje de transmisión',
  }),
  factoryId: 1,
  managerId: 2,
  assigneeId: 3,
  createdByUserId: 9,
  createdAt: new Date('2026-11-20T12:41:00.000Z'),
});

const federico = { id: 3, firstName: 'Federico', lastName: 'Paz' };

const detail = (overrides: Partial<QuoteRequestDetail> = {}): QuoteRequestDetail => ({
  request,
  factory: {
    id: 1,
    legalName: 'EDASA',
    code: 'EDA',
    cuit: null,
    categoryName: 'Autopartes',
    paymentTerms: null,
    active: true,
  },
  manager: { id: 2, firstName: 'Laura', lastName: 'Gómez', mail: null, phone: null, active: true },
  assignee: federico,
  documents: [],
  quotations: [],
  dismissal: null,
  expiredOffersWarning: false,
  history: [],
  ...overrides,
});

describe('QuoteRequestDetailResponse', () => {
  it('suma al recurso base la desestimación, el aviso y el historial, vacíos si no hay nada', () => {
    const body = QuoteRequestDetailResponse.from(detail());

    expect(body).toMatchObject({ dismissal: null, expiredOffersWarning: false, history: [] });
    expect(Object.keys(body).sort()).toEqual([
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
    ]);
  });

  it('mantiene los ids de la fábrica y del encargado como texto y el del asignado como número', () => {
    const body = QuoteRequestDetailResponse.from(detail());

    expect([body.manager.factoryId, body.manager.id, body.factory.id]).toEqual(['1', '2', '1']);
    expect([body.id, body.assignee.id]).toEqual([123, 3]);
  });

  it('arma la desestimación con la fecha en ISO 8601 UTC y sin los borradores eliminados', () => {
    const body = QuoteRequestDetailResponse.from(
      detail({
        dismissal: { at: new Date('2026-11-20T14:40:00.000Z'), reason: 'El cliente canceló el pedido', by: federico },
      }),
    );

    expect(body.dismissal).toEqual({
      at: '2026-11-20T14:40:00.000Z',
      reason: 'El cliente canceló el pedido',
      by: federico,
    });
  });

  it('arma cada elemento del historial, con el usuario nulo si lo hizo el sistema', () => {
    const body = QuoteRequestDetailResponse.from(
      detail({
        history: [
          {
            at: new Date('2026-11-02T13:10:00.000Z'),
            quotationCode: null,
            from: null,
            to: 'PENDING',
            actor: 'USER',
            user: federico,
            reason: null,
          },
          {
            at: new Date('2026-11-14T03:05:00.000Z'),
            quotationCode: 'COT-120-1',
            from: 'QUOTED',
            to: 'EXPIRED',
            actor: 'SYSTEM',
            user: null,
            reason: null,
          },
        ],
      }),
    );

    expect(body.history).toEqual([
      {
        at: '2026-11-02T13:10:00.000Z',
        quotationCode: null,
        from: null,
        to: 'PENDING',
        actor: 'USER',
        user: federico,
        reason: null,
      },
      {
        at: '2026-11-14T03:05:00.000Z',
        quotationCode: 'COT-120-1',
        from: 'QUOTED',
        to: 'EXPIRED',
        actor: 'SYSTEM',
        user: null,
        reason: null,
      },
    ]);
  });

  it('informa el aviso de ofertas vencidas', () => {
    expect(QuoteRequestDetailResponse.from(detail({ expiredOffersWarning: true })).expiredOffersWarning).toBe(true);
  });
});
