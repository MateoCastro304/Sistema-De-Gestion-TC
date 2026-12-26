/** Tipo de un ítem: un conjunto o una reparación tienen componentes; una pieza individual, no. */
export const ITEM_TYPES = ['SINGLE_PART', 'ASSEMBLY', 'REPAIR'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

/** Moneda de los importes. Las partidas se cargan en la moneda de la cotización (RN28). */
export type MeasureUnit = 'KG' | 'M';

export type MaterialData = {
  materialId: number;
  presentation: string;
  unit: MeasureUnit;
  supplierId: number;
  /** Cantidad para todo el lote, en kg o en metros. */
  quantity: number;
  unitPrice: number;
};

export type OwnProcessData = {
  /** Número dentro del ítem (D-95). Sin número, es un componente nuevo. */
  id?: number;
  processTypeId: number;
  description: string;
  hoursPerUnit: number;
  hourlyRate: number;
};

export type OutsourcedProcessData = {
  id?: number;
  name: string;
  description: string;
  supplierId: number;
  /** Costo total del servicio para todo el lote. */
  totalCost: number;
};

export type PaintingData = {
  paintType: string;
  supplierId: number;
  /** Litros para todo el lote. */
  liters: number;
  pricePerLiter: number;
  hoursPerUnit: number;
  hourlyRate: number;
};

export type SparePartData = {
  id?: number;
  description: string;
  supplierId: number;
  quantityPerUnit: number;
  unitPrice: number;
};
