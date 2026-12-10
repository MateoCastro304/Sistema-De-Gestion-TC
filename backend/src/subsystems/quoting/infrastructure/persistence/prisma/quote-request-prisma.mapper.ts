import { Prisma } from '../../../../../generated/prisma/client';
import { QuoteRequest, QuoteRequestStatus } from '../../../core/domain/entities/quote-request.entity';

/** Qué se lee de la solicitud para armar la entidad. */
export const QUOTE_REQUEST_INCLUDE = { status: true } satisfies Prisma.QuoteRequestInclude;

/** La fila de la solicitud con su estado, tal como la lee Prisma. */
export type QuoteRequestRow = Prisma.QuoteRequestGetPayload<{ include: typeof QUOTE_REQUEST_INCLUDE }>;

/** Convierte la fila de la solicitud en entidad y resuelve su estado para escribirlo. */
export class QuoteRequestPrismaMapper {
  static toDomain(row: QuoteRequestRow): QuoteRequest {
    return QuoteRequest.reconstruct({
      id: row.id,
      number: row.number,
      status: row.status.name as QuoteRequestStatus,
      managerFactoryId: row.managerFactoryId,
    });
  }

  /** El estado de la solicitud, buscado por (scope, name) como fija ADR-016. */
  static statusConnect(status: QuoteRequestStatus) {
    return { connect: { scope_name: { scope: 'QUOTE_REQUEST', name: status } } } as const;
  }
}
