import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { Quotation } from '../../../core/domain/entities/quotation.entity';
import { QuoteItem } from '../../../core/domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../core/domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../core/domain/ports/quotation.repository';
import { QUOTATION_INCLUDE, QuotationPrismaMapper } from './quotation-prisma.mapper';

@Injectable()
export class PrismaQuotationRepository implements QuotationRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async findById(id: number): Promise<Quotation | null> {
    const row = await this.clients.current().quote.findUnique({ where: { id }, include: QUOTATION_INCLUDE });
    return row ? QuotationPrismaMapper.toDomain(row) : null;
  }

  // Los ítems quitados se borran, los nuevos se insertan y los demás se actualizan. Los componentes de un ítem
  // se reescriben completos: su número dentro del ítem no cambia porque lo asigna el dominio.
  async save(quotation: Quotation): Promise<Quotation> {
    const client = this.clients.current();
    const items = quotation.getItems();

    await client.quoteItem.deleteMany({
      where: { quoteId: quotation.getId(), id: { notIn: items.flatMap((item) => item.getId() ?? []) } },
    });

    for (const item of items) {
      const columns = QuotationPrismaMapper.itemColumns(quotation, item);
      const itemId =
        item.getId() === null
          ? (await client.quoteItem.create({ data: { quoteId: quotation.getId(), ...columns } })).id
          : (await client.quoteItem.update({ where: { id: item.getId() as number }, data: columns })).id;
      await this.replaceComponents(itemId, item);
    }

    await client.quote.update({
      where: { id: quotation.getId() },
      data: QuotationPrismaMapper.totalsColumns(quotation),
    });

    const saved = await this.findById(quotation.getId());
    if (!saved) {
      throw new QuotationNotFound(quotation.getId());
    }
    return saved;
  }

  async countItemsUsingPart(partId: number): Promise<number> {
    return await this.clients.current().quoteItem.count({ where: { partId } });
  }

  async countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(partIds.map((id) => [id, 0]));
    if (partIds.length === 0) return counts;

    const rows = await this.clients.current().quoteItem.findMany({
      where: { partId: { in: partIds }, quote: { status: { name: { not: 'DRAFT' } } } },
      select: { partId: true, quoteId: true },
      distinct: ['partId', 'quoteId'],
    });
    for (const row of rows) counts.set(row.partId, (counts.get(row.partId) ?? 0) + 1);
    return counts;
  }

  private async replaceComponents(itemId: number, item: QuoteItem) {
    const client = this.clients.current();
    const where = { quoteItemId: itemId };
    await client.quotedMaterial.deleteMany({ where });
    await client.quotedOwnProcess.deleteMany({ where });
    await client.quotedOutsourcedProcess.deleteMany({ where });
    await client.quotedPainting.deleteMany({ where });
    await client.quotedSparePart.deleteMany({ where });
    await client.quotedItemFile.deleteMany({ where });

    const columns = QuotationPrismaMapper.componentColumns(item, itemId);
    await client.quotedMaterial.create({ data: columns.material });
    await client.quotedOwnProcess.createMany({ data: columns.ownProcesses });
    await client.quotedOutsourcedProcess.createMany({ data: columns.outsourcedProcesses });
    if (columns.painting) await client.quotedPainting.create({ data: columns.painting });
    await client.quotedSparePart.createMany({ data: columns.spareParts });
    await client.quotedItemFile.createMany({ data: columns.files });
  }
}
