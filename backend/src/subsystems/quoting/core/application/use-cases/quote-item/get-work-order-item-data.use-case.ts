import { Injectable } from '@nestjs/common';
import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';
import { UnsupportedItemType } from '../../../domain/errors/unsupported-item-type.error';
import { CatalogDirectory, ItemCatalog } from '../../../domain/ports/catalog-directory.port';
import { ItemDocument, ItemDocuments } from '../../../domain/ports/item-documents.port';
import { WorkOrderItemPlan, WorkOrderItemReader } from '../../../domain/ports/work-order-item-reader.port';
import type { MeasureUnit } from '../../../domain/value-objects/item-components.vo';
import type { ItemType } from '../../../domain/value-objects/item-components.vo';
import { GetWorkOrderItemSummaries, WorkOrderItemSummary } from './get-work-order-item-summaries.use-case';

export type PlannedStep = {
  position: number;
  kind: 'MATERIAL' | 'OWN_PROCESS' | 'OUTSOURCED_PROCESS' | 'PAINTING' | 'SPARE_PART';
  componentPath: string[];
  name: string;
  description: string | null;
  hoursPerUnit: number | null;
  quantity: number | null;
  unit: MeasureUnit | null;
  supplier: { id: number; legalName: string } | null;
};

export type WorkOrderItemData = WorkOrderItemSummary & {
  itemType: ItemType;
  componentCount: number;
  deliveryDays: number;
  plannedSteps: PlannedStep[];
  documents: (ItemDocument & { componentPath: string[] })[];
};

/** Un paso todavía sin número ni ruta: eso lo pone la lista completa. */
type StepData = Omit<PlannedStep, 'position' | 'componentPath'>;

/** Un ítem cotizado con su plan sin importes y sus archivos (CU-19). Hoy, solo piezas individuales. */
@Injectable()
export class GetWorkOrderItemData {
  constructor(
    private readonly items: WorkOrderItemReader,
    private readonly summaries: GetWorkOrderItemSummaries,
    private readonly catalog: CatalogDirectory,
    private readonly documents: ItemDocuments,
  ) {}

  async execute(itemId: number): Promise<WorkOrderItemData> {
    const [record] = await this.items.findByIds([itemId]);
    if (!record) {
      throw new QuoteItemNotFound(itemId);
    }
    if (record.itemType !== 'SINGLE_PART') {
      throw new UnsupportedItemType(itemId, record.itemType);
    }
    const plan = await this.items.findPlan(itemId);
    if (!plan) {
      throw new QuoteItemNotFound(itemId);
    }
    const [summary] = await this.summaries.execute([itemId]);
    const catalog = await this.catalog.resolve(GetWorkOrderItemData.references(plan));
    const documents = await this.documents.describe(plan.documentIds);

    return {
      ...summary,
      itemType: record.itemType,
      // Una pieza individual no tiene componentes, y por eso sus pasos y archivos van sin ruta.
      componentCount: 0,
      deliveryDays: record.deliveryDays,
      plannedSteps: GetWorkOrderItemData.steps(plan, catalog).map((step, index) => ({
        position: index + 1,
        componentPath: [],
        ...step,
      })),
      documents: documents.map((document) => ({ ...document, componentPath: [] })),
    };
  }

  private static references(plan: WorkOrderItemPlan) {
    return {
      materialIds: plan.material ? [plan.material.materialId] : [],
      processTypeIds: plan.ownProcesses.map((process) => process.processTypeId),
      supplierIds: [
        ...(plan.material ? [plan.material.supplierId] : []),
        ...plan.outsourcedProcesses.map((process) => process.supplierId),
        ...(plan.painting ? [plan.painting.supplierId] : []),
        ...plan.spareParts.map((part) => part.supplierId),
      ],
    };
  }

  /** En el orden del contrato: material, procesos propios, tercerizados, pintura y repuestos. */
  private static steps(plan: WorkOrderItemPlan, catalog: ItemCatalog): StepData[] {
    const supplier = (id: number) => {
      const found = catalog.suppliers.find((candidate) => candidate.id === id)!;
      return { id: found.id, legalName: found.legalName };
    };
    const step = (data: Pick<StepData, 'kind' | 'name'> & Partial<StepData>): StepData => ({
      description: null,
      hoursPerUnit: null,
      quantity: null,
      unit: null,
      supplier: null,
      ...data,
    });

    const steps: StepData[] = [];
    if (plan.material) {
      const { materialId, supplierId, presentation, quantity, unit } = plan.material;
      const material = catalog.materials.find((candidate) => candidate.id === materialId)!;
      steps.push(
        step({
          kind: 'MATERIAL',
          name: `${material.name} ${material.quality}`,
          description: presentation,
          quantity,
          unit,
          supplier: supplier(supplierId),
        }),
      );
    }
    for (const process of plan.ownProcesses) {
      const type = catalog.processTypes.find((candidate) => candidate.id === process.processTypeId)!;
      steps.push(
        step({
          kind: 'OWN_PROCESS',
          name: type.name,
          description: process.description,
          hoursPerUnit: process.hoursPerUnit,
        }),
      );
    }
    for (const process of plan.outsourcedProcesses) {
      steps.push(
        step({
          kind: 'OUTSOURCED_PROCESS',
          name: process.name,
          description: process.description,
          supplier: supplier(process.supplierId),
        }),
      );
    }
    if (plan.painting) {
      steps.push(
        step({
          kind: 'PAINTING',
          name: plan.painting.paintType,
          hoursPerUnit: plan.painting.hoursPerUnit,
          supplier: supplier(plan.painting.supplierId),
        }),
      );
    }
    for (const part of plan.spareParts) {
      // El repuesto no tiene nombre aparte: su descripción es la que lo identifica.
      steps.push(
        step({
          kind: 'SPARE_PART',
          name: part.description,
          description: part.description,
          quantity: part.quantityPerUnit,
          supplier: supplier(part.supplierId),
        }),
      );
    }
    return steps;
  }
}
