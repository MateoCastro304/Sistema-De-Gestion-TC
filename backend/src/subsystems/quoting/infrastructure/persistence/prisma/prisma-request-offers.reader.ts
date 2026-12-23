import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { RequestOffer, RequestOffersReader } from '../../../core/domain/ports/request-offers-reader.port';

@Injectable()
export class PrismaRequestOffersReader extends RequestOffersReader {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async ofRequests(requestIds: number[]): Promise<RequestOffer[]> {
    if (requestIds.length === 0) return [];

    const rows = await this.clients.current().quote.findMany({
      where: { quoteRequestId: { in: requestIds } },
      select: { quoteRequestId: true, expiresAt: true, status: { select: { name: true } } },
    });

    return rows.map((row) => ({
      requestId: row.quoteRequestId,
      status: row.status.name,
      expiresAt: row.expiresAt ? row.expiresAt.toISOString().slice(0, 10) : null,
    }));
  }
}
