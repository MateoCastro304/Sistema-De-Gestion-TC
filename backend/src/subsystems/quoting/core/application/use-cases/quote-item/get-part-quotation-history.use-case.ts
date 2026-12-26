import { Injectable } from '@nestjs/common';
import { QuotationStatus } from '../../../domain/entities/quotation.entity';
import { ByDrawingOrCodeCriteria } from '../../../domain/part-search-criteria';
import { ItemWorkOrders } from '../../../domain/ports/item-work-orders.port';
import { PartDirectory, PartRef } from '../../../domain/ports/part-directory.port';
import { PartHistoryReader } from '../../../domain/ports/part-history-reader.port';
import { PartAppearance } from '../../../domain/value-objects/part-appearance.vo';
import { PartHistory } from '../../../domain/value-objects/part-history.vo';

export type GetPartQuotationHistoryInput = {
  factoryId: number;
  /** Número de plano o código interno. */
  drawing: string;
};

export type PartQuotationEntry = {
  quotationId: number;
  quotationCode: string;
  quotationStatus: QuotationStatus;
  quotedAt: string;
  currency: string;
  exchangeRate: number;
  itemId: number;
  itemPosition: number;
  isComponent: boolean;
  quantity: number;
  unitPrice: number | null;
  awarded: boolean;
  /** Sin valor hasta que exista la finalización del trabajo (CU-30, D-118). */
  costDeviation: number | null;
  notes: string | null;
  workOrderId: number | null;
};

export type PartQuotationGroup = { part: PartRef; quotations: PartQuotationEntry[] };

/** Las cotizaciones emitidas de un número de plano en una fábrica, agrupadas por pieza (CU-16). No escribe nada. */
@Injectable()
export class GetPartQuotationHistory {
  constructor(
    private readonly parts: PartDirectory,
    private readonly history: PartHistoryReader,
    private readonly workOrders: ItemWorkOrders,
  ) {}

  async execute(input: GetPartQuotationHistoryInput): Promise<PartQuotationGroup[]> {
    const criteria = new ByDrawingOrCodeCriteria(input.drawing);
    const { exact: parts } = await criteria.find(input.factoryId, this.parts);
    if (parts.length === 0) return [];

    const records = await this.history.appearancesOfParts(parts.map((part) => part.id));
    const appearances = records.map((record) => PartAppearance.of(record));
    const workOrderByItem = await this.workOrdersOf(appearances);

    return PartHistory.groupByPart(parts, appearances).map((history) => ({
      part: history.getPart(),
      quotations: history
        .getAppearances()
        .map((appearance) => this.toEntry(appearance, workOrderByItem.get(appearance.getRootItemId()) ?? null)),
    }));
  }

  /** El id de la orden de trabajo de cada ítem de primer nivel adjudicado. */
  private async workOrdersOf(appearances: PartAppearance[]): Promise<Map<number, number>> {
    const awarded = appearances.filter((appearance) => appearance.isAwarded());
    const itemIds = [...new Set(awarded.map((appearance) => appearance.getRootItemId()))];
    if (itemIds.length === 0) return new Map();

    const orders = await this.workOrders.findByItemIds(itemIds);
    return new Map(orders.map((order) => [order.quoteItemId, order.id]));
  }

  private toEntry(appearance: PartAppearance, workOrderId: number | null): PartQuotationEntry {
    const quotation = appearance.getQuotation();
    return {
      quotationId: quotation.id,
      quotationCode: quotation.code,
      quotationStatus: quotation.status,
      quotedAt: quotation.quotedAt,
      currency: quotation.currency,
      exchangeRate: quotation.exchangeRate,
      itemId: appearance.getItemId(),
      itemPosition: appearance.getItemPosition(),
      isComponent: appearance.isComponent(),
      quantity: appearance.getQuantity(),
      unitPrice: appearance.getUnitPrice(),
      awarded: appearance.isAwarded(),
      costDeviation: null,
      notes: quotation.notes,
      workOrderId,
    };
  }
}
