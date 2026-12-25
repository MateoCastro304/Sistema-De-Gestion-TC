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
import { PartDirectory, PartRef } from '../../../domain/ports/part-directory.port';
import { QuotationHeader, QuotationHeaderReader } from '../../../domain/ports/quotation-header-reader.port';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import { StaffDirectory } from '../../../domain/ports/staff-directory.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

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

export type ItemDetail = NodeDetail & {
  quantity: number;
  deliveryDays: number;
  discount: ItemDiscount | null;
  pricing: ItemPricing;
};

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

    const details = items.map((item) => GetQuotationDetail.itemDetail(quotation, item, references));
    const projectedExpiresAt = quotation.isDraft() ? BusinessDays.add(this.clock.today(), header.validityDays) : null;
    return { header, projectedExpiresAt, items: details, totals: quotation.totals() };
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

  private static itemDetail(quotation: Quotation, item: QuoteItem, references: ItemReferences): ItemDetail {
    const quantity = item.getQuantity();
    return {
      ...GetQuotationDetail.nodeDetail(item, quantity, quotation.positionOf(item), references),
      quantity,
      deliveryDays: item.getDeliveryDays() as number,
      discount: item.getDiscount(),
      pricing: quotation.pricingOf(item),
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
