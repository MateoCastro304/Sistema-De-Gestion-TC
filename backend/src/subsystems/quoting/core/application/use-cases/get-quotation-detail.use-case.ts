import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { BusinessDays } from '../../domain/value-objects/business-days.vo';
import { Quotation, QuotationTotals } from '../../domain/entities/quotation';
import { ItemDiscount, ItemPricing, OutsourcedProcess, OwnProcess, QuoteItem, SparePart } from '../../domain/entities/quote-item';
import { QuotationNotFound } from '../../domain/errors/quotation-not-found.error';
import { MaterialData, PaintingData } from '../../domain/value-objects/item-components';
import { CatalogDirectory, ItemCatalog, MaterialRef, ProcessTypeRef, SupplierRef } from '../../domain/ports/catalog-directory.port';
import { ItemDocument, ItemDocuments } from '../../domain/ports/item-documents.port';
import { PartDirectory, PartRef } from '../../domain/ports/part-directory.port';
import { QuotationHeader, QuotationHeaderReader } from '../../domain/ports/quotation-header.reader';
import { QuotationRepository } from '../../domain/ports/quotation.repository';

export type ItemDetail = {
  id: number;
  position: number;
  part: PartRef;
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
    private readonly clock: ClockPort,
  ) {}

  /** Une lo que `quoting` calcula (costos, precios, totales) con lo que le informan los otros subsistemas. */
  async execute(quotationId: number): Promise<QuotationDetail> {
    const quotation = await this.quotations.findById(quotationId);
    if (!quotation) {
      throw new QuotationNotFound(quotationId);
    }
    const items = quotation.getItems();
    const header = await this.headers.read(quotationId);
    const parts = await this.parts.getMany(items.map((item) => item.getPartId()));
    const catalog = await this.catalog.resolve({
      materialIds: items.map((item) => item.getMaterial().materialId),
      processTypeIds: items.flatMap((item) => item.getOwnProcesses().map((process) => process.processTypeId)),
      supplierIds: items.flatMap((item) => GetQuotationDetail.supplierIds(item)),
    });

    const details: ItemDetail[] = [];
    for (const item of items) {
      const documents = await this.documents.describe(item.getDocumentIds());
      details.push(GetQuotationDetail.itemDetail(quotation, item, parts, catalog, documents));
    }
    const projectedExpiresAt = quotation.isDraft() ? BusinessDays.add(this.clock.today(), header.validityDays) : null;
    return { header, projectedExpiresAt, items: details, totals: quotation.totals() };
  }

  private static itemDetail(
    quotation: Quotation,
    item: QuoteItem,
    parts: PartRef[],
    catalog: ItemCatalog,
    documents: ItemDocument[],
  ): ItemDetail {
    const costs = item.componentCosts();
    const supplier = (id: number) => catalog.suppliers.find((candidate) => candidate.id === id) as SupplierRef;
    const painting = item.getPainting();
    const material = item.getMaterial();

    return {
      id: item.getId() as number,
      position: quotation.positionOf(item),
      part: parts.find((part) => part.id === item.getPartId()) as PartRef,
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
