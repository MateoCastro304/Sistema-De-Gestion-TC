import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { NewQuotation, Quotation, QuotationStatus } from '../../../core/domain/entities/quotation.entity';
import { QuoteItem } from '../../../core/domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../core/domain/errors/quotation-not-found.error';
import { QuotationRepository } from '../../../core/domain/ports/quotation.repository';
import { StatusChange } from '../../../core/domain/value-objects/status-change.vo';
import { QUOTATION_INCLUDE, QuotationPrismaMapper } from './quotation-prisma.mapper';

@Injectable()
export class PrismaQuotationRepository implements QuotationRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async findById(id: number): Promise<Quotation | null> {
    const row = await this.clients.current().quote.findUnique({ where: { id }, include: QUOTATION_INCLUDE });
    return row ? QuotationPrismaMapper.toDomain(row) : null;
  }

  async findByRequest(requestId: number): Promise<Quotation[]> {
    const rows = await this.clients.current().quote.findMany({
      where: { quoteRequestId: requestId },
      include: QUOTATION_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => QuotationPrismaMapper.toDomain(row));
  }

  async create(draft: NewQuotation): Promise<Quotation> {
    const client = this.clients.current();
    const status = await client.status.findUniqueOrThrow({
      where: { scope_name: { scope: 'QUOTE', name: 'DRAFT' } },
    });
    const row = await client.quote.create({
      data: {
        quoteRequestId: draft.quoteRequestId,
        sequence: draft.sequence,
        statusId: status.id,
        responsibleUserId: draft.responsibleUserId,
        currency: draft.currency,
        exchangeRate: draft.general.exchangeRate,
        validityDays: draft.general.validityDays,
        notes: draft.general.notes,
        // La creación queda en el historial (RN49) en la misma escritura, sin estado anterior.
        statusChanges: {
          create: { toStatusId: status.id, changedByUserId: draft.responsibleUserId, changedAt: draft.createdAt },
        },
      },
      include: QUOTATION_INCLUDE,
    });
    return QuotationPrismaMapper.toDomain(row);
  }

  // Los ítems y componentes quitados se borran, los nuevos se insertan y los demás se actualizan.
  async save(quotation: Quotation): Promise<Quotation> {
    const client = this.clients.current();
    const items = quotation.getItems();

    const keptIds = items.flatMap((item) => item.tree()).flatMap((node) => node.getId() ?? []);
    await client.quoteItem.deleteMany({ where: { quoteId: quotation.getId(), id: { notIn: keptIds } } });

    for (const item of items) {
      const columns = QuotationPrismaMapper.itemColumns(quotation, item);
      await this.saveItem(item, { quoteId: quotation.getId(), parentItemId: null }, columns, item.getQuantity());
    }

    await client.quote.update({
      where: { id: quotation.getId() },
      data: { ...QuotationPrismaMapper.generalColumns(quotation), ...QuotationPrismaMapper.totalsColumns(quotation) },
    });

    const saved = await this.findById(quotation.getId());
    if (!saved) {
      throw new QuotationNotFound(quotation.getId());
    }
    return saved;
  }

  // Los ítems, sus componentes y sus vínculos a archivos se eliminan en cascada. Los archivos no se tocan.
  async delete(quotationId: number): Promise<void> {
    await this.clients.current().quote.delete({ where: { id: quotationId } });
  }

  // El estado va en el WHERE del propio DELETE: si otra transacción la está emitiendo, la base espera a que termine y
  // vuelve a evaluar la condición.
  async deleteDraft(quotationId: number): Promise<boolean> {
    const client = this.clients.current();
    const draft = await client.status.findUniqueOrThrow({
      where: { scope_name: { scope: 'QUOTE', name: 'DRAFT' } },
      select: { id: true },
    });
    const { count } = await client.quote.deleteMany({ where: { id: quotationId, statusId: draft.id } });
    return count > 0;
  }

  async countItemsUsingPart(partId: number): Promise<number> {
    return await this.clients.current().quoteItem.count({ where: { partId } });
  }

  async countItemsByPart(partIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(partIds.map((id) => [id, 0]));
    if (partIds.length === 0) return counts;

    const rows = await this.clients.current().quoteItem.groupBy({
      by: ['partId'],
      where: { partId: { in: partIds } },
      _count: { _all: true },
    });
    for (const row of rows) counts.set(row.partId, row._count._all);
    return counts;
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

  // `expires_at` es DATE: se compara con el día como fecha, nunca con un instante (ADR-025, punto 7).
  async findIdsToExpire(today: string): Promise<number[]> {
    const rows = await this.clients.current().quote.findMany({
      where: { status: { scope: 'QUOTE', name: 'QUOTED' }, expiresAt: { lt: new Date(`${today}T00:00:00.000Z`) } },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => row.id);
  }

  async statusesByRequest(requestId: number): Promise<QuotationStatus[]> {
    const rows = await this.clients.current().quote.findMany({
      where: { quoteRequestId: requestId },
      select: { status: { select: { name: true } } },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => row.status.name as QuotationStatus);
  }

  // El `WHERE` sobre el estado de partida hace la escritura condicional: si otra corrida ya la cambió, no escribe nada
  // y el historial no se duplica. Tiene que correr dentro de la transacción del caso de uso, junto con el historial.
  async saveStatusChange(quotationId: number, change: StatusChange<QuotationStatus>): Promise<boolean> {
    const client = this.clients.current();
    const from = await this.statusId(change.getFrom());
    const to = await this.statusId(change.getTo());

    const { count } = await client.quote.updateMany({
      where: { id: quotationId, statusId: from },
      data: { statusId: to },
    });
    if (count === 0) {
      return false;
    }
    await client.quoteStatusChange.create({
      data: {
        quoteId: quotationId,
        fromStatusId: from,
        toStatusId: to,
        changedByUserId: change.getChangedByUserId(),
        changedAt: change.getAt(),
      },
    });
    return true;
  }

  /** El id del estado, buscado por (scope, name) como fija ADR-016. */
  private async statusId(name: QuotationStatus): Promise<number> {
    const status = await this.clients.current().status.findUniqueOrThrow({
      where: { scope_name: { scope: 'QUOTE', name } },
      select: { id: true },
    });
    return status.id;
  }

  /**
   * Guarda un ítem o un componente con sus partidas y después sus componentes, que necesitan su id. El orden de los
   * componentes es el de creación: los nuevos se insertan al final.
   */
  private async saveItem(
    item: QuoteItem,
    place: { quoteId: number; parentItemId: number | null },
    columns:
      ReturnType<typeof QuotationPrismaMapper.itemColumns> | ReturnType<typeof QuotationPrismaMapper.componentColumns>,
    effectiveQuantity: number,
  ): Promise<void> {
    const client = this.clients.current();
    const id = item.getId();
    const itemId =
      id === null
        ? (await client.quoteItem.create({ data: { ...place, ...columns } })).id
        : (await client.quoteItem.update({ where: { id }, data: columns })).id;
    await this.replaceLines(itemId, item);

    for (const component of item.getComponents()) {
      const quantity = component.effectiveQuantity(effectiveQuantity);
      await this.saveItem(
        component,
        { quoteId: place.quoteId, parentItemId: itemId },
        QuotationPrismaMapper.componentColumns(component, quantity),
        quantity,
      );
    }
  }

  // Las partidas se reescriben completas: su número dentro del ítem no cambia porque lo asigna el dominio.
  private async replaceLines(itemId: number, item: QuoteItem) {
    const client = this.clients.current();
    const where = { quoteItemId: itemId };
    await client.quotedMaterial.deleteMany({ where });
    await client.quotedOwnProcess.deleteMany({ where });
    await client.quotedOutsourcedProcess.deleteMany({ where });
    await client.quotedPainting.deleteMany({ where });
    await client.quotedSparePart.deleteMany({ where });
    await client.quotedItemFile.deleteMany({ where });

    const columns = QuotationPrismaMapper.lineColumns(item, itemId);
    if (columns.material) await client.quotedMaterial.create({ data: columns.material });
    await client.quotedOwnProcess.createMany({ data: columns.ownProcesses });
    await client.quotedOutsourcedProcess.createMany({ data: columns.outsourcedProcesses });
    if (columns.painting) await client.quotedPainting.create({ data: columns.painting });
    await client.quotedSparePart.createMany({ data: columns.spareParts });
    await client.quotedItemFile.createMany({ data: columns.files });
  }
}
