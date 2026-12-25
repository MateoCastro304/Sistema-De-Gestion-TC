import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import {
  QuotationListFilter,
  QuotationListReader,
  QuotationListRecord,
} from '../../../core/domain/ports/quotation-list-reader.port';

const date = (value: Date): string => value.toISOString().slice(0, 10);

const INCLUDE = {
  status: true,
  quoteRequest: true,
  // Solo los de primer nivel: los componentes de un conjunto no son ítems de la cotización.
  _count: { select: { items: { where: { parentItemId: null } } } },
} satisfies Prisma.QuoteInclude;

type QuoteRow = Prisma.QuoteGetPayload<{ include: typeof INCLUDE }>;

/** Lee de solo lectura la lista de cotizaciones y sus solicitudes, que son de `quoting`. */
@Injectable()
export class PrismaQuotationListReader implements QuotationListReader {
  constructor(private readonly clients: PrismaClientProvider) {}

  async search(
    filter: QuotationListFilter,
    page: { page: number; limit: number },
  ): Promise<{ records: QuotationListRecord[]; total: number }> {
    const client = this.clients.current();
    const where = PrismaQuotationListReader.where(filter);
    const [total, rows] = await Promise.all([
      client.quote.count({ where }),
      client.quote.findMany({
        where,
        include: INCLUDE,
        orderBy: [
          { quoteRequest: { requestDate: 'desc' } },
          { quoteRequest: { number: 'desc' } },
          { sequence: 'desc' },
        ],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
      }),
    ]);

    return { records: rows.map((quote) => PrismaQuotationListReader.toRecord(quote)), total };
  }

  async ofRequest(requestId: number): Promise<QuotationListRecord[]> {
    const rows = await this.clients.current().quote.findMany({
      where: { quoteRequestId: requestId },
      include: INCLUDE,
      orderBy: { sequence: 'asc' },
    });
    return rows.map((quote) => PrismaQuotationListReader.toRecord(quote));
  }

  async responsibleIds(): Promise<number[]> {
    const rows = await this.clients
      .current()
      .quote.findMany({ distinct: ['responsibleUserId'], select: { responsibleUserId: true } });
    return rows.map((row) => row.responsibleUserId);
  }

  private static toRecord(quote: QuoteRow): QuotationListRecord {
    const itemCount = quote._count.items;
    return {
      id: quote.id,
      code: `COT-${quote.quoteRequest.number}-${quote.sequence}`,
      status: quote.status.name,
      request: {
        id: quote.quoteRequest.id,
        code: `COT-${quote.quoteRequest.number}`,
        requestDate: date(quote.quoteRequest.requestDate),
        description: quote.quoteRequest.description,
      },
      managerFactoryId: quote.quoteRequest.managerFactoryId,
      managerId: quote.quoteRequest.managerCustomerId,
      responsibleUserId: quote.responsibleUserId,
      currency: quote.currency,
      itemCount,
      finalPrice: itemCount === 0 ? null : quote.finalPrice.toNumber(),
      expiresAt: quote.expiresAt ? date(quote.expiresAt) : null,
    };
  }

  private static where(filter: QuotationListFilter): Prisma.QuoteWhereInput {
    const request: Prisma.QuoteRequestWhereInput = {};
    if (filter.factoryId !== undefined) request.managerFactoryId = filter.factoryId;
    if (filter.managerId !== undefined) request.managerCustomerId = filter.managerId;
    if (filter.descriptionKey) request.descriptionKey = { contains: filter.descriptionKey };
    if (filter.requestDateFrom || filter.requestDateTo) {
      request.requestDate = {
        ...(filter.requestDateFrom ? { gte: new Date(filter.requestDateFrom) } : {}),
        ...(filter.requestDateTo ? { lte: new Date(filter.requestDateTo) } : {}),
      };
    }

    return {
      ...(Object.keys(request).length > 0 ? { quoteRequest: request } : {}),
      ...(filter.status ? { status: { scope: 'QUOTE', name: filter.status } } : {}),
      ...(filter.responsibleId !== undefined ? { responsibleUserId: filter.responsibleId } : {}),
      ...(filter.partIds ? { items: { some: { partId: { in: filter.partIds } } } } : {}),
    };
  }
}
