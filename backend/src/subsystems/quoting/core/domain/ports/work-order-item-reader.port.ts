import type { ItemType } from '../value-objects/item-components.vo';
import type { MeasureUnit } from '../value-objects/item-components.vo';

/** Un ítem de primer nivel con la cotización y el solicitante de los que sale. */
export type WorkOrderItemRecord = {
  itemId: number;
  /** Número del ítem entre los de primer nivel de su cotización. */
  itemPosition: number;
  itemType: ItemType;
  description: string;
  quantity: number;
  deliveryDays: number;
  partId: number;
  quotationId: number;
  quotationCode: string;
  factoryId: number;
  managerId: number;
};

/** Lo cotizado para fabricar un ítem y sus componentes, sin importes, con las referencias sin resolver. */
export type WorkOrderItemPlan = {
  material: {
    materialId: number;
    supplierId: number;
    presentation: string;
    /** Para todo el lote. */
    quantity: number;
    unit: MeasureUnit;
  } | null;
  ownProcesses: { processTypeId: number; description: string; hoursPerUnit: number }[];
  outsourcedProcesses: { name: string; description: string; supplierId: number }[];
  painting: { paintType: string; supplierId: number; hoursPerUnit: number } | null;
  spareParts: { description: string; supplierId: number; quantityPerUnit: number }[];
  documentIds: string[];
  /** Los componentes directos, en orden de alta; vacío en una pieza individual. */
  components: { description: string; plan: WorkOrderItemPlan }[];
};

/** Lectura de los ítems cotizados que necesitan las órdenes de trabajo (CU-19). Solo ítems de primer nivel. */
export abstract class WorkOrderItemReader {
  /** Ids de los ítems cuya descripción normalizada contiene el texto ya normalizado. */
  abstract findIdsByDescription(descriptionKey: string): Promise<number[]>;
  /** Los ítems que existan, ordenados por id. */
  abstract findByIds(itemIds: number[]): Promise<WorkOrderItemRecord[]>;
  /** El plan del ítem con el de todos sus componentes, en todos los niveles. */
  abstract findPlan(itemId: number): Promise<WorkOrderItemPlan | null>;
}
