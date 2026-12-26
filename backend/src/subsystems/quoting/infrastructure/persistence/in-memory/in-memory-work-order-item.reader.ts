import { TextKey } from '../../../../../shared/domain/text-key';
import {
  WorkOrderItemPlan,
  WorkOrderItemReader,
  WorkOrderItemRecord,
} from '../../../core/domain/ports/work-order-item-reader.port';

/** Un plan sin nada cotizado, salvo lo que se indique. */
export const aPlan = (overrides: Partial<WorkOrderItemPlan> = {}): WorkOrderItemPlan => ({
  material: null,
  ownProcesses: [],
  outsourcedProcesses: [],
  painting: null,
  spareParts: [],
  documentIds: [],
  components: [],
  ...overrides,
});

/** Ítems en memoria: lo que no se agregó no existe. */
export class InMemoryWorkOrderItemReader extends WorkOrderItemReader {
  private readonly records = new Map<number, WorkOrderItemRecord>();
  private readonly plans = new Map<number, WorkOrderItemPlan>();

  add(overrides: Partial<WorkOrderItemRecord> = {}, plan: Partial<WorkOrderItemPlan> = {}): WorkOrderItemRecord {
    const itemId = overrides.itemId ?? this.records.size + 1;
    const record: WorkOrderItemRecord = {
      itemId,
      itemPosition: 1,
      itemType: 'SINGLE_PART',
      description: 'Eje de transmisión',
      quantity: 4,
      deliveryDays: 10,
      partId: 1,
      quotationId: 31,
      quotationCode: 'COT-123-1',
      factoryId: 1,
      managerId: 2,
      ...overrides,
    };
    this.records.set(itemId, record);
    this.plans.set(itemId, aPlan(plan));
    return record;
  }

  async findIdsByDescription(descriptionKey: string): Promise<number[]> {
    return [...this.records.values()]
      .filter((record) => TextKey.create(record.description).getValue().includes(descriptionKey))
      .map((record) => record.itemId)
      .sort((a, b) => a - b);
  }

  async findByIds(itemIds: number[]): Promise<WorkOrderItemRecord[]> {
    return [...this.records.values()]
      .filter((record) => itemIds.includes(record.itemId))
      .sort((a, b) => a.itemId - b.itemId);
  }

  async findPlan(itemId: number): Promise<WorkOrderItemPlan | null> {
    return this.plans.get(itemId) ?? null;
  }
}
