import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { BusinessDays } from '../../domain/value-objects/business-days.vo';
import { Quotation, QuotationTotals } from '../../domain/entities/quotation.entity';
import {
  ItemDiscount,
  ItemPricing,
  OutsourcedProcess,
  OwnProcess,
  QuoteItem,
  SparePart,
} from '../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../domain/errors/quotation-not-found.error';
import { MaterialData, PaintingData } from '../../domain/value-objects/item-components.vo';
import {
  CatalogDirectory,
  ItemCatalog,
  MaterialRef,
  ProcessTypeRef,
  SupplierRef,
} from '../../domain/ports/catalog-directory.port';
import { ItemDocument, ItemDocuments } from '../../domain/ports/item-documents.port';
import { ItemWorkOrder, ItemWorkOrders } from '../../domain/ports/item-work-orders.port';
import { PartDirectory, PartRef } from '../../domain/ports/part-directory.port';
import { QuotationHeader, QuotationHeaderReader } from '../../domain/ports/quotation-header-reader.port';
import { PurchaseOrderDocument, PurchaseOrderDocuments } from '../../domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository, StoredPurchaseOrder } from '../../domain/ports/purchase-order.repository';
import { QuotationHistoryReader } from '../../domain/ports/quotation-history-reader.port';
import { RequesterDirectory } from '../../domain/ports/requester-directory.port';
import { StaffDirectory, StaffRef } from '../../domain/ports/staff-directory.port';
import type { PurchaseOrderType } from '../../domain/value-objects/purchase-order.vo';
import { QuotationRepository } from '../../domain/ports/quotation.repository';

/** La orden de compra de la cotización, con su documento y quien la registró (contrato §3.16). */
export type PurchaseOrderDetail = {
  type: PurchaseOrderType;
  number: string | null;
  reference: string;
  date: string;
  document: PurchaseOrderDocument | null;
  notes: string | null;
  totalAmount: number;
  registeredAt: Date;
  registeredBy: StaffRef;
};

/** Un cambio de estado del historial (RN49). */
export type StatusChangeDetail = {
  at: Date;
  from: string | null;
  to: string;
  actor: 'USER' | 'SYSTEM';
  user: StaffRef | null;
  reason: string | null;
};

export type ItemDetail = {
  id: number;
  position: number;
  /** `otherItemCount`: cuántos otros ítems, de esta o de otra cotización, usan la pieza (D-97). */
  part: PartRef & { otherItemCount: number };
  description: string;
  quantity: number;
  deliveryDays: number;
  documents: ItemDocument[];
  material: { data: MaterialData; ref: MaterialRef; supplier: SupplierRef; cost: number };
  ownProcesses: (OwnProcess & { processType: ProcessTypeRef; costPerUnit: number })[];
  outsourcedProcesses: (OutsourcedProcess & { supplier: SupplierRef })[];
  painting: (PaintingData & { supplier: SupplierRef; supplyCost: number; laborCostPerUnit: number }) | null;
  spareParts: (SparePart & { supplier: SupplierRef; costPerUnit: number })[];
  discount: ItemDiscount | null;
  pricing: ItemPricing;
  /** `null` antes de la orden de compra; después, si la orden incluyó el ítem. */
  awarded: boolean | null;
  agreedUnitPrice: number | null;
  agreedTotalPrice: number | null;
  workOrder: Omit<ItemWorkOrder, 'quoteItemId'> | null;
};

/** La cotización completa: el recurso que devuelven la consulta y los endpoints de ítems (D-75). */
export type QuotationDetail = {
  header: QuotationHeader;
  /** Solo en borrador: el vencimiento si se emitiera hoy (RN30). */
  projectedExpiresAt: string | null;
  items: ItemDetail[];
  totals: QuotationTotals;
  /** `null` salvo en una cotización adjudicada (total o parcialmente). */
  purchaseOrder: PurchaseOrderDetail | null;
  history: StatusChangeDetail[];
};

@Injectable()
export class GetQuotationDetail {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly headers: QuotationHeaderReader,
    private readonly parts: PartDirectory,
    private readonly catalog: CatalogDirectory,
    private readonly documents: ItemDocuments,
    private readonly requesters: RequesterDirectory,
    private readonly staff: StaffDirectory,
    private readonly clock: ClockPort,
    private readonly purchaseOrders: PurchaseOrderRepository,
    private readonly purchaseOrderDocuments: PurchaseOrderDocuments,
    private readonly itemWorkOrders: ItemWorkOrders,
    private readonly history: QuotationHistoryReader,
  ) {}

  /** Une lo que `quoting` calcula (costos, precios, totales) con lo que le informan los otros subsistemas. */
  async execute(quotationId: number): Promise<QuotationDetail> {
    const quotation = await this.quotations.findById(quotationId);
    if (!quotation) {
      throw new QuotationNotFound(quotationId);
    }
    const items = quotation.getItems();
    const header = await this.header(quotationId);
    const partIds = items.map((item) => item.getPartId());
    const parts = await this.parts.getMany(partIds);
    const itemsByPart = await this.quotations.countItemsByPart(partIds);
    const catalog = await this.catalog.resolve({
      materialIds: items.map((item) => item.getMaterial().materialId),
      processTypeIds: items.flatMap((item) => item.getOwnProcesses().map((process) => process.processTypeId)),
      supplierIds: items.flatMap((item) => GetQuotationDetail.supplierIds(item)),
    });

    const storedOrder = await this.purchaseOrders.findByQuotationId(quotationId);
    const workOrders = await this.itemWorkOrders.findByItemIds(items.flatMap((item) => item.getId() ?? []));

    const details: ItemDetail[] = [];
    for (const item of items) {
      const documents = await this.documents.describe(item.getDocumentIds());
      const itemDetail = GetQuotationDetail.itemDetail(quotation, item, parts, itemsByPart, catalog, documents);
      const workOrder = workOrders.find((order) => order.quoteItemId === item.getId());
      details.push({
        ...itemDetail,
        awarded: storedOrder ? item.isAwarded() : null,
        agreedUnitPrice: item.getAgreedUnitPrice(),
        agreedTotalPrice: item.getAgreedTotalPrice(),
        workOrder: workOrder
          ? {
              id: workOrder.id,
              code: workOrder.code,
              status: workOrder.status,
              delayed: workOrder.delayed,
              agreedDeliveryDate: workOrder.agreedDeliveryDate,
            }
          : null,
      });
    }
    const projectedExpiresAt = quotation.isDraft() ? BusinessDays.add(this.clock.today(), header.validityDays) : null;
    return {
      header,
      projectedExpiresAt,
      items: details,
      totals: quotation.totals(),
      purchaseOrder: storedOrder ? await this.purchaseOrderOf(quotation, header.code, storedOrder) : null,
      history: await this.historyOf(quotationId),
    };
  }

  private async purchaseOrderOf(
    quotation: Quotation,
    quotationCode: string,
    stored: StoredPurchaseOrder,
  ): Promise<PurchaseOrderDetail> {
    const { order } = stored;
    const documentId = order.getDocumentId();
    const total = quotation.getItems().reduce((sum, item) => sum + (item.getAgreedTotalPrice() ?? 0), 0);
    return {
      type: order.getType(),
      number: order.getNumber(),
      reference: order.reference(quotationCode),
      date: order.getDate(),
      document: documentId ? await this.purchaseOrderDocuments.find(stored.quotationId, documentId) : null,
      notes: order.getNotes(),
      totalAmount: Math.round(total * 100) / 100,
      registeredAt: stored.registeredAt,
      registeredBy: await this.staff.user(stored.registeredByUserId),
    };
  }

  private async historyOf(quotationId: number): Promise<StatusChangeDetail[]> {
    const changes = await this.history.ofQuotation(quotationId);
    const users = new Map<number, StaffRef>();
    for (const userId of new Set(changes.flatMap((change) => change.changedByUserId ?? []))) {
      users.set(userId, await this.staff.user(userId));
    }
    return changes.map((change) => ({
      at: change.at,
      from: change.from,
      to: change.to,
      actor: change.changedByUserId === null ? 'SYSTEM' : 'USER',
      user: change.changedByUserId === null ? null : (users.get(change.changedByUserId) as StaffRef),
      reason: change.reason,
    }));
  }

  /** Completa lo que la cotización y su solicitud guardan como referencias con lo que informan `customers` e `identity`. */
  private async header(quotationId: number): Promise<QuotationHeader> {
    const { request, responsibleUserId, ...record } = await this.headers.read(quotationId);
    const { managerFactoryId, managerId, assigneeUserId, ...requestData } = request;
    const manager = await this.requesters.manager(managerFactoryId, managerId);
    const factory = await this.requesters.factory(managerFactoryId);
    return {
      ...record,
      request: {
        ...requestData,
        manager: {
          factoryId: String(manager.factoryId),
          id: String(manager.id),
          firstName: manager.firstName,
          lastName: manager.lastName,
        },
        factory: {
          id: String(factory.id),
          legalName: factory.legalName,
          code: factory.code,
          paymentTerms: factory.paymentTerms,
        },
        assignee: await this.staff.user(assigneeUserId),
      },
      responsible: await this.staff.user(responsibleUserId),
    };
  }

  private static itemDetail(
    quotation: Quotation,
    item: QuoteItem,
    parts: PartRef[],
    itemsByPart: Map<number, number>,
    catalog: ItemCatalog,
    documents: ItemDocument[],
  ): Omit<ItemDetail, 'awarded' | 'agreedUnitPrice' | 'agreedTotalPrice' | 'workOrder'> {
    const costs = item.componentCosts();
    const supplier = (id: number) => catalog.suppliers.find((candidate) => candidate.id === id) as SupplierRef;
    const painting = item.getPainting();
    const material = item.getMaterial();

    return {
      id: item.getId() as number,
      position: quotation.positionOf(item),
      part: {
        ...(parts.find((part) => part.id === item.getPartId()) as PartRef),
        // El conteo incluye al propio ítem: los otros son uno menos.
        otherItemCount: (itemsByPart.get(item.getPartId()) ?? 1) - 1,
      },
      description: item.getDescription(),
      quantity: item.getQuantity(),
      deliveryDays: item.getDeliveryDays(),
      documents,
      material: {
        data: material,
        ref: catalog.materials.find((candidate) => candidate.id === material.materialId) as MaterialRef,
        supplier: supplier(material.supplierId),
        cost: costs.material,
      },
      ownProcesses: item.getOwnProcesses().map((process, index) => ({
        ...process,
        processType: catalog.processTypes.find((type) => type.id === process.processTypeId) as ProcessTypeRef,
        costPerUnit: costs.ownProcesses[index],
      })),
      outsourcedProcesses: item
        .getOutsourcedProcesses()
        .map((process) => ({ ...process, supplier: supplier(process.supplierId) })),
      painting:
        painting && costs.painting
          ? {
              ...painting,
              supplier: supplier(painting.supplierId),
              supplyCost: costs.painting.supply,
              laborCostPerUnit: costs.painting.laborPerUnit,
            }
          : null,
      spareParts: item.getSpareParts().map((part, index) => ({
        ...part,
        supplier: supplier(part.supplierId),
        costPerUnit: costs.spareParts[index],
      })),
      discount: item.getDiscount(),
      pricing: quotation.pricingOf(item),
    };
  }

  private static supplierIds(item: QuoteItem): number[] {
    const painting = item.getPainting();
    return [
      item.getMaterial().supplierId,
      ...item.getOutsourcedProcesses().map((process) => process.supplierId),
      ...(painting ? [painting.supplierId] : []),
      ...item.getSpareParts().map((part) => part.supplierId),
    ];
  }
}
