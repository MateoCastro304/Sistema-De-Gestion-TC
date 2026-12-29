import { Prisma } from '../../../../../generated/prisma/client';
import { TextKey } from '../../../../../shared/domain/text-key';
import { QuoteRequest, QuoteRequestStatus } from '../../../core/domain/entities/quote-request.entity';
import { QuoteRequestDetails } from '../../../core/domain/value-objects/quote-request-details.vo';

export type QuoteRequestRow = Prisma.QuoteRequestGetPayload<{ include: { status: true } }>;

export class QuoteRequestPrismaMapper {
  static toDomain(row: QuoteRequestRow): QuoteRequest {
    return QuoteRequest.reconstruct({
      id: row.id,
      number: row.number,
      status: row.status.name as QuoteRequestStatus,
      details: QuoteRequestDetails.reconstruct({
        // La columna es `date`: Prisma la entrega a medianoche UTC.
        requestDate: row.requestDate.toISOString().slice(0, 10),
        customerReference: row.customerReference,
        description: row.description,
      }),
      factoryId: row.managerFactoryId,
      managerId: row.managerCustomerId,
      assigneeId: row.assignedUserId,
      createdByUserId: row.createdByUserId,
      createdAt: row.createdAt,
    });
  }

  /**
   * El estado se enlaza por `(scope, name)`, nunca por id (ADR-016). El alta queda en el historial (RN49), sin estado
   * anterior y con quien la registró: va en la misma escritura, así no se guarda una sin la otra.
   */
  static toCreateData(request: QuoteRequest, number: number): Prisma.QuoteRequestCreateInput {
    const details = request.getDetails();
    return {
      number,
      requestDate: new Date(`${details.getRequestDate()}T00:00:00.000Z`),
      customerReference: details.getCustomerReference(),
      description: details.getDescription(),
      descriptionKey: TextKey.create(details.getDescription()).getValue(),
      createdAt: request.getCreatedAt(),
      status: QuoteRequestPrismaMapper.statusConnect(request.getStatus()),
      customer: {
        connect: { factoryId_id: { factoryId: request.getFactoryId(), id: request.getManagerId() } },
      },
      assignedTo: { connect: { id: request.getAssigneeId() } },
      createdBy: { connect: { id: request.getCreatedByUserId() } },
      statusChanges: {
        create: {
          toStatus: QuoteRequestPrismaMapper.statusConnect(request.getStatus()),
          changedBy: { connect: { id: request.getCreatedByUserId() } },
          changedAt: request.getCreatedAt(),
        },
      },
    };
  }

  /** El estado de la solicitud, buscado por (scope, name) como fija ADR-016. */
  static statusConnect(status: QuoteRequestStatus) {
    return { connect: { scope_name: { scope: 'QUOTE_REQUEST', name: status } } } as const;
  }
}
