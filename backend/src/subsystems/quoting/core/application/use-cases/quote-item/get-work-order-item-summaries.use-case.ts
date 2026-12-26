import { Injectable } from '@nestjs/common';
import { PartDirectory, PartRef } from '../../../domain/ports/part-directory.port';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import { WorkOrderItemReader, WorkOrderItemRecord } from '../../../domain/ports/work-order-item-reader.port';

export type WorkOrderItemSummary = {
  itemId: number;
  description: string;
  quantity: number;
  quotation: { id: number; code: string; itemId: number; itemPosition: number };
  factory: { id: string; legalName: string; code: string };
  manager: { factoryId: string; id: string; firstName: string; lastName: string | null };
  part: PartRef;
};

/** Los datos de varios ítems cotizados, con su cotización, cliente y pieza, y sin importes (CU-19). */
@Injectable()
export class GetWorkOrderItemSummaries {
  constructor(
    private readonly items: WorkOrderItemReader,
    private readonly parts: PartDirectory,
    private readonly requesters: RequesterDirectory,
  ) {}

  /** Los ids que no existan no aparecen en el resultado. */
  async execute(itemIds: number[]): Promise<WorkOrderItemSummary[]> {
    if (itemIds.length === 0) return [];
    return await this.describe(await this.items.findByIds(itemIds));
  }

  private async describe(records: WorkOrderItemRecord[]): Promise<WorkOrderItemSummary[]> {
    const parts = await this.parts.getMany([...new Set(records.map((record) => record.partId))]);
    const factories = new Map<number, WorkOrderItemSummary['factory']>();
    const managers = new Map<string, WorkOrderItemSummary['manager']>();

    const summaries: WorkOrderItemSummary[] = [];
    for (const record of records) {
      // Cada fábrica y cada encargado se piden una sola vez, aunque se repitan en la página.
      let factory = factories.get(record.factoryId);
      if (!factory) {
        const found = await this.requesters.factory(record.factoryId);
        factory = { id: String(found.id), legalName: found.legalName, code: found.code };
        factories.set(record.factoryId, factory);
      }
      const managerKey = `${record.factoryId}-${record.managerId}`;
      let manager = managers.get(managerKey);
      if (!manager) {
        const found = await this.requesters.manager(record.factoryId, record.managerId);
        manager = {
          factoryId: String(found.factoryId),
          id: String(found.id),
          firstName: found.firstName,
          lastName: found.lastName,
        };
        managers.set(managerKey, manager);
      }

      summaries.push({
        itemId: record.itemId,
        description: record.description,
        quantity: record.quantity,
        quotation: {
          id: record.quotationId,
          code: record.quotationCode,
          itemId: record.itemId,
          itemPosition: record.itemPosition,
        },
        factory,
        manager,
        part: parts.find((part) => part.id === record.partId) as PartRef,
      });
    }
    return summaries;
  }
}
