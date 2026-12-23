import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { QuotationStatus } from '../../../core/domain/entities/quotation.entity';
import { PartHistoryReader } from '../../../core/domain/ports/part-history-reader.port';
import { PartAppearanceRecord } from '../../../core/domain/value-objects/part-appearance.vo';

const date = (value: Date): string => value.toISOString().slice(0, 10);
const numOrNull = (value: Prisma.Decimal | null): number | null => (value === null ? null : value.toNumber());

/** Todos los ítems de la cotización, para recorrer el árbol de conjuntos y numerar los de primer nivel. */
const INCLUDE = {
  status: true,
  quoteRequest: { select: { number: true } },
  items: {
    select: { id: true, parentItemId: true, partId: true, quantity: true, unitPrice: true, agreedUnitPrice: true },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.QuoteInclude;

type QuoteRow = Prisma.QuoteGetPayload<{ include: typeof INCLUDE }>;
type ItemRow = QuoteRow['items'][number];

/** Lee de solo lectura en qué cotizaciones emitidas figura una pieza, que son de `quoting`. */
@Injectable()
export class PrismaPartHistoryReader implements PartHistoryReader {
  constructor(private readonly clients: PrismaClientProvider) {}

  async appearancesOfParts(partIds: number[]): Promise<PartAppearanceRecord[]> {
    const quotes = await this.clients.current().quote.findMany({
      where: { status: { scope: 'QUOTE', name: { not: 'DRAFT' } }, items: { some: { partId: { in: partIds } } } },
      include: INCLUDE,
    });
    const wanted = new Set(partIds);
    return quotes.flatMap((quote) => PrismaPartHistoryReader.toRecords(quote, wanted));
  }

  private static toRecords(quote: QuoteRow, partIds: Set<number>): PartAppearanceRecord[] {
    const quotation = {
      id: quote.id,
      code: `COT-${quote.quoteRequest.number}-${quote.sequence}`,
      status: quote.status.name as QuotationStatus,
      requestNumber: quote.quoteRequest.number,
      sequence: quote.sequence,
      // Una cotización emitida siempre tiene fecha de cotización.
      quotedAt: date(quote.quotedAt as Date),
      currency: quote.currency,
      exchangeRate: quote.exchangeRate.toNumber(),
      notes: quote.notes,
    };
    const byId = new Map(quote.items.map((item) => [item.id, item]));
    const rootIds = quote.items.filter((item) => item.parentItemId === null).map((item) => item.id);

    return quote.items
      .filter((item) => partIds.has(item.partId))
      .map((item) => {
        const lineage = PrismaPartHistoryReader.lineageOf(item, byId);
        const root = lineage[lineage.length - 1];
        return {
          partId: item.partId,
          quotation,
          lineage: lineage.map((level) => ({ itemId: level.id, quantity: level.quantity })),
          root: {
            position: rootIds.indexOf(root.id) + 1,
            unitPrice: numOrNull(root.unitPrice),
            agreedUnitPrice: numOrNull(root.agreedUnitPrice),
          },
        };
      });
  }

  /** Del ítem hasta el de primer nivel que lo contiene. */
  private static lineageOf(item: ItemRow, byId: Map<number, ItemRow>): ItemRow[] {
    const lineage = [item];
    let parentId = item.parentItemId;
    while (parentId !== null) {
      // El padre es un ítem de la misma cotización.
      const parent = byId.get(parentId) as ItemRow;
      lineage.push(parent);
      parentId = parent.parentItemId;
    }
    return lineage;
  }
}
