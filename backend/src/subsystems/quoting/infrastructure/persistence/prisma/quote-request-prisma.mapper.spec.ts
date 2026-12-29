import { QuoteRequest } from '../../../core/domain/entities/quote-request.entity';
import { QuoteRequestDetails } from '../../../core/domain/value-objects/quote-request-details.vo';
import { QuoteRequestPrismaMapper, QuoteRequestRow } from './quote-request-prisma.mapper';

const CREATED_AT = new Date('2026-12-07T10:00:00.000Z');

const row: QuoteRequestRow = {
  id: 7,
  number: 123,
  statusId: 99,
  managerCustomerId: 2,
  managerFactoryId: 10,
  assignedUserId: 3,
  requestDate: new Date('2026-12-05T00:00:00.000Z'),
  customerReference: 'OC-45',
  description: 'Fabricación de un Eje',
  descriptionKey: 'fabricacion de un eje',
  lastQuoteSequence: 0,
  createdByUserId: 4,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  status: { id: 99, name: 'IN_QUOTATION', scope: 'QUOTE_REQUEST' },
};

describe('QuoteRequestPrismaMapper', () => {
  it('rehidrata la solicitud, con la fecha como AAAA-MM-DD y el estado por su nombre', () => {
    const request = QuoteRequestPrismaMapper.toDomain(row);

    expect(request.getCode()).toBe('COT-123');
    expect(request.getStatus()).toBe('IN_QUOTATION');
    expect(request.getId()).toBe(7);
    expect([request.getFactoryId(), request.getManagerId()]).toEqual([10, 2]);
    expect([request.getAssigneeId(), request.getCreatedByUserId()]).toEqual([3, 4]);
    expect(request.getCreatedAt()).toEqual(CREATED_AT);
    expect(request.getDetails().getRequestDate()).toBe('2026-12-05');
    expect(request.getDetails().getCustomerReference()).toBe('OC-45');
    expect(request.getDetails().getDescription()).toBe('Fabricación de un Eje');
  });

  it('arma el alta con la descripción normalizada y el estado enlazado por alcance y nombre', () => {
    const request = QuoteRequest.create({
      details: QuoteRequestDetails.create(
        { requestDate: '2026-12-05', description: 'Fabricación de un Eje' },
        '2026-12-07',
      ),
      requester: { factoryId: 10, managerId: 2, factoryActive: true, managerActive: true },
      assigneeId: 3,
      createdByUserId: 4,
      createdAt: CREATED_AT,
    });

    expect(QuoteRequestPrismaMapper.toCreateData(request, 124)).toEqual({
      number: 124,
      requestDate: new Date('2026-12-05T00:00:00.000Z'),
      customerReference: null,
      description: 'Fabricación de un Eje',
      descriptionKey: 'fabricacion de un eje',
      createdAt: CREATED_AT,
      status: { connect: { scope_name: { scope: 'QUOTE_REQUEST', name: 'PENDING' } } },
      customer: { connect: { factoryId_id: { factoryId: 10, id: 2 } } },
      assignedTo: { connect: { id: 3 } },
      createdBy: { connect: { id: 4 } },
      statusChanges: {
        create: {
          toStatus: { connect: { scope_name: { scope: 'QUOTE_REQUEST', name: 'PENDING' } } },
          changedBy: { connect: { id: 4 } },
          changedAt: CREATED_AT,
        },
      },
    });
  });
});
