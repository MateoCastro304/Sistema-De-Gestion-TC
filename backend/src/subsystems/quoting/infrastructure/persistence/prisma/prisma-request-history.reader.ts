import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { RequestHistoryReader, RequestHistoryRecord } from '../../../core/domain/ports/request-history-reader.port';

@Injectable()
export class PrismaRequestHistoryReader extends RequestHistoryReader {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async ofRequest(requestId: number): Promise<RequestHistoryRecord[]> {
    const client = this.clients.current();
    const request = await client.quoteRequest.findUnique({ where: { id: requestId }, select: { number: true } });
    if (!request) return [];

    const [requestChanges, quoteChanges] = await Promise.all([
      client.quoteRequestStatusChange.findMany({
        where: { quoteRequestId: requestId },
        include: { fromStatus: true, toStatus: true },
        orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
      }),
      client.quoteStatusChange.findMany({
        where: { quote: { quoteRequestId: requestId } },
        include: { fromStatus: true, toStatus: true, quote: { select: { sequence: true } } },
        orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
      }),
    ]);

    const records: RequestHistoryRecord[] = [
      ...requestChanges.map((change) => ({
        at: change.changedAt,
        quotationCode: null,
        from: change.fromStatus?.name ?? null,
        to: change.toStatus.name,
        changedByUserId: change.changedByUserId,
        reason: change.reason,
      })),
      ...quoteChanges.map((change) => ({
        at: change.changedAt,
        quotationCode: `COT-${request.number}-${change.quote.sequence}`,
        from: change.fromStatus?.name ?? null,
        to: change.toStatus.name,
        changedByUserId: change.changedByUserId,
        reason: change.reason,
      })),
    ];
    // Por instante ascendente. A igual instante: primero el cambio de la solicitud y después el de las cotizaciones, y dentro
    // de cada nivel por id (cada consulta ya viene ordenada así y `sort` es estable). Si un evento necesita reflejar otra
    // secuencia causal (por ejemplo, HU-23 al adjudicar), tiene que registrarse con instantes distintos.
    return records.sort((a, b) => a.at.getTime() - b.at.getTime());
  }
}
