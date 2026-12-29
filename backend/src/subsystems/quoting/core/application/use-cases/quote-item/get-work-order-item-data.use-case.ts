import { Injectable } from '@nestjs/common';
import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';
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

/** El plan de un ítem o de un componente, con las descripciones que llevan a él desde el ítem. */
type PlanLevel = { componentPath: string[]; plan: WorkOrderItemPlan };

/** Un ítem cotizado con el plan sin importes y los archivos de él y de todos sus componentes (CU-19). */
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
    const plan = await this.items.findPlan(itemId);
    if (!plan) {
      throw new QuoteItemNotFound(itemId);
    }
    const [summary] = await this.summaries.execute([itemId]);
    const levels = GetWorkOrderItemData.levels(plan);
    const catalog = await this.catalog.resolve(GetWorkOrderItemData.references(levels));

    return {
      ...summary,
      itemType: record.itemType,
      // El primer nivel es el propio ítem.
      componentCount: levels.length - 1,
      deliveryDays: record.deliveryDays,
      plannedSteps: levels
        .flatMap(({ componentPath, plan }) =>
          GetWorkOrderItemData.steps(plan, catalog).map((step) => ({ componentPath, ...step })),
        )
        .map((step, index) => ({ position: index + 1, ...step })),
      documents: await this.describeDocuments(levels),
    };
  }

  /** Un archivo vinculado en varios niveles se pide una sola vez y se informa una vez por vínculo (D-123). */
  private async describeDocuments(levels: PlanLevel[]): Promise<WorkOrderItemData['documents']> {
    const ids = new Set(levels.flatMap(({ plan }) => plan.documentIds));
    const documents = await this.documents.describe([...ids]);
    return levels.flatMap(({ componentPath, plan }) =>
      plan.documentIds.flatMap((id) =>
        documents.filter((document) => document.id === id).map((document) => ({ ...document, componentPath })),
      ),
    );
  }

  /** El ítem y sus componentes en todos los niveles, cada uno seguido de los suyos. */
  private static levels(plan: WorkOrderItemPlan, componentPath: string[] = []): PlanLevel[] {
    return [
      { componentPath, plan },
      ...plan.components.flatMap((component) =>
        GetWorkOrderItemData.levels(component.plan, [...componentPath, component.description]),
      ),
    ];
  }

  private static references(levels: PlanLevel[]) {
    const perLevel = levels.map(({ plan }) => GetWorkOrderItemData.referencesOf(plan));
    return {
      materialIds: perLevel.flatMap((level) => level.materialIds),
      processTypeIds: perLevel.flatMap((level) => level.processTypeIds),
      supplierIds: perLevel.flatMap((level) => level.supplierIds),
    };
  }

  private static referencesOf(plan: WorkOrderItemPlan) {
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
