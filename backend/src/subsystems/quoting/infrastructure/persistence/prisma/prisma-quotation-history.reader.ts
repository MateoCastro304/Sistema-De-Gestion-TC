import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import {
  QuotationHistoryReader,
  QuotationHistoryRecord,
} from '../../../core/domain/ports/quotation-history-reader.port';

@Injectable()
export class PrismaQuotationHistoryReader extends QuotationHistoryReader {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async ofQuotation(quotationId: number): Promise<QuotationHistoryRecord[]> {
    const changes = await this.clients.current().quoteStatusChange.findMany({
      where: { quoteId: quotationId },
      include: { fromStatus: true, toStatus: true },
      orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    });
    return changes.map((change) => ({
      at: change.changedAt,
      from: change.fromStatus?.name ?? null,
      to: change.toStatus.name,
      changedByUserId: change.changedByUserId,
      reason: change.reason,
    }));
  }
}
