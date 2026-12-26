import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { BusinessDays } from '../../../domain/value-objects/business-days.vo';
import { Quotation, QuotationTotals } from '../../../domain/entities/quotation.entity';
import {
  ItemCosts,
  ItemDiscount,
  ItemPricing,
  OutsourcedProcess,
  OwnProcess,
  QuoteItem,
  SparePart,
} from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { ItemType, MaterialData, PaintingData } from '../../../domain/value-objects/item-components.vo';
import {
  CatalogDirectory,
  ItemCatalog,
  MaterialRef,
  ProcessTypeRef,
  SupplierRef,
} from '../../../domain/ports/catalog-directory.port';
import { ItemDocument, ItemDocuments } from '../../../domain/ports/item-documents.port';
import { ItemWorkOrder, ItemWorkOrders } from '../../../domain/ports/item-work-orders.port';
import { PartDirectory, PartRef } from '../../../domain/ports/part-directory.port';
import { QuotationHeader, QuotationHeaderReader } from '../../../domain/ports/quotation-header-reader.port';
import { PurchaseOrderDocument, PurchaseOrderDocuments } from '../../../domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository, StoredPurchaseOrder } from '../../../domain/ports/purchase-order.repository';
import { QuotationHistoryReader } from '../../../domain/ports/quotation-history-reader.port';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import { StaffDirectory, StaffRef } from '../../../domain/ports/staff-directory.port';
import type { PurchaseOrderType } from '../../../domain/value-objects/purchase-order.vo';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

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

/** Lo que tiene un ítem en cualquier nivel: el de primer nivel y cada uno de sus componentes. */
export type NodeDetail = {
  id: number;
  /** Su orden dentro de la cotización o del ítem que lo contiene. */
  position: number;
  type: ItemType;
  /** `otherItemCount`: cuántos otros ítems, de esta o de otra cotización, usan la pieza (D-97). */
  part: PartRef & { otherItemCount: number };
  description: string;
  documents: ItemDocument[];
  material: { data: MaterialData; ref: MaterialRef; supplier: SupplierRef; cost: number } | null;
  ownProcesses: (OwnProcess & { processType: ProcessTypeRef; costPerUnit: number })[];
  outsourcedProcesses: (OutsourcedProcess & { supplier: SupplierRef })[];
  painting: (PaintingData & { supplier: SupplierRef; supplyCost: number; laborCostPerUnit: number }) | null;
  spareParts: (SparePart & { supplier: SupplierRef; costPerUnit: number })[];
  costs: ItemCosts;
  components: ComponentDetail[];
};

export type ComponentDetail = NodeDetail & { quantityPerAssembly: number; effectiveQuantity: number };

/** Lo que la orden de compra dejó en un ítem de primer nivel (contrato §3.16). Los componentes no lo llevan. */
export type ItemAward = {
  /** `null` antes de la orden de compra; después, si la orden incluyó el ítem. */
  awarded: boolean | null;
  agreedUnitPrice: number | null;
  agreedTotalPrice: number | null;
  workOrder: Omit<ItemWorkOrder, 'quoteItemId'> | null;
};

export type ItemDetail = NodeDetail & {
  quantity: number;
  deliveryDays: number;
  discount: ItemDiscount | null;
  pricing: ItemPricing;
} & ItemAward;

/** Lo que informan los otros subsistemas sobre todos los ítems de la cotización. */
type ItemReferences = {
  parts: PartRef[];
  itemsByPart: Map<number, number>;
  catalog: ItemCatalog;
  documents: Map<QuoteItem, ItemDocument[]>;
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
    const references = await this.references(items.flatMap((item) => item.tree()));

    const storedOrder = await this.purchaseOrders.findByQuotationId(quotationId);
    const workOrders = await this.itemWorkOrders.findByItemIds(items.flatMap((item) => item.getId() ?? []));

    const details = items.map((item) => ({
      ...GetQuotationDetail.itemDetail(quotation, item, references),
      ...GetQuotationDetail.awardOf(item, storedOrder !== null, workOrders),
    }));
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

  private async references(nodes: QuoteItem[]): Promise<ItemReferences> {
    const partIds = [...new Set(nodes.map((node) => node.getPartId()))];
    const parts = await this.parts.getMany(partIds);
    const itemsByPart = await this.quotations.countItemsByPart(partIds);
    const catalog = await this.catalog.resolve({
      materialIds: nodes.flatMap((node) => node.getMaterial()?.materialId ?? []),
      processTypeIds: nodes.flatMap((node) => node.getOwnProcesses().map((process) => process.processTypeId)),
      supplierIds: nodes.flatMap((node) => GetQuotationDetail.supplierIds(node)),
    });
    const documents = new Map<QuoteItem, ItemDocument[]>();
    for (const node of nodes) {
      documents.set(node, await this.documents.describe(node.getDocumentIds()));
    }
    return { parts, itemsByPart, catalog, documents };
  }

  private async purchaseOrderOf(
    quotation: Quotation,
    quotationCode: string,
    stored: StoredPurchaseOrder,
  ): Promise<PurchaseOrderDetail> {
    const { order } = stored;
    const documentId = order.getDocumentId();
    return {
      type: order.getType(),
      number: order.getNumber(),
      reference: order.reference(quotationCode),
      date: order.getDate(),
      document: documentId ? await this.purchaseOrderDocuments.find(stored.quotationId, documentId) : null,
      notes: order.getNotes(),
      totalAmount: quotation.agreedTotalAmount(),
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
    references: ItemReferences,
  ): Omit<ItemDetail, keyof ItemAward> {
    const quantity = item.getQuantity();
    return {
      ...GetQuotationDetail.nodeDetail(item, quantity, quotation.positionOf(item), references),
      quantity,
      deliveryDays: item.getDeliveryDays() as number,
      discount: item.getDiscount(),
      pricing: quotation.pricingOf(item),
    };
  }

  private static awardOf(item: QuoteItem, hasOrder: boolean, workOrders: ItemWorkOrder[]): ItemAward {
    const workOrder = workOrders.find((order) => order.quoteItemId === item.getId());
    return {
      awarded: hasOrder ? item.isAwarded() : null,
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
    };
  }

  /** El ítem y sus componentes, con los costos de cada uno para su cantidad efectiva (RN46). */
  private static nodeDetail(
    node: QuoteItem,
    effectiveQuantity: number,
    position: number,
    references: ItemReferences,
  ): NodeDetail {
    const { parts, itemsByPart, catalog, documents } = references;
    const costs = node.lineCosts();
    const supplier = (id: number) => catalog.suppliers.find((candidate) => candidate.id === id) as SupplierRef;
    const painting = node.getPainting();
    const material = node.getMaterial();

    return {
      id: node.getId() as number,
      position,
      type: node.getType(),
      part: {
        ...(parts.find((part) => part.id === node.getPartId()) as PartRef),
        // El conteo incluye al propio ítem: los otros son uno menos.
        otherItemCount: (itemsByPart.get(node.getPartId()) ?? 1) - 1,
      },
      description: node.getDescription(),
      documents: documents.get(node) ?? [],
      material: material
        ? {
            data: material,
            ref: catalog.materials.find((candidate) => candidate.id === material.materialId) as MaterialRef,
            supplier: supplier(material.supplierId),
            cost: costs.material,
          }
        : null,
      ownProcesses: node.getOwnProcesses().map((process, index) => ({
        ...process,
        processType: catalog.processTypes.find((type) => type.id === process.processTypeId) as ProcessTypeRef,
        costPerUnit: costs.ownProcesses[index],
      })),
      outsourcedProcesses: node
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
      spareParts: node.getSpareParts().map((part, index) => ({
        ...part,
        supplier: supplier(part.supplierId),
        costPerUnit: costs.spareParts[index],
      })),
      costs: node.costs(effectiveQuantity),
      components: node.getComponents().map((component, index) => {
        const quantity = component.effectiveQuantity(effectiveQuantity);
        return {
          ...GetQuotationDetail.nodeDetail(component, quantity, index + 1, references),
          quantityPerAssembly: component.getQuantity(),
          effectiveQuantity: quantity,
        };
      }),
    };
  }

  private static supplierIds(item: QuoteItem): number[] {
    const material = item.getMaterial();
    const painting = item.getPainting();
    return [
      ...(material ? [material.supplierId] : []),
      ...item.getOutsourcedProcesses().map((process) => process.supplierId),
      ...(painting ? [painting.supplierId] : []),
      ...item.getSpareParts().map((part) => part.supplierId),
    ];
  }
}
