import { QuotingValidationError } from '../errors/quoting-validation.error';

/** Moneda de los importes. Los componentes se cargan en la moneda de la cotización (RN28). */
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

const AMOUNT_MESSAGE = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';

/** Un número mayor a 0 con hasta dos decimales (escenario 19). */
export function requireAmount(field: string, value: unknown, missingMessage: string): number {
  if (value === undefined || value === null || value === '') {
    throw new QuotingValidationError(field, missingMessage);
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new QuotingValidationError(field, AMOUNT_MESSAGE);
  }
  const cents = value * 100;
  if (Math.abs(cents - Math.round(cents)) > 1e-6) {
    throw new QuotingValidationError(field, AMOUNT_MESSAGE);
  }
  return value;
}

/** Un identificador de un registro del catálogo. */
export function requireId(field: string, value: unknown, missingMessage: string): number {
  if (value === undefined || value === null) {
    throw new QuotingValidationError(field, missingMessage);
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new QuotingValidationError(field, missingMessage);
  }
  return value;
}

/** Un texto no vacío de hasta `max` caracteres. */
export function requireText(field: string, value: unknown, max: number, missingMessage: string): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    throw new QuotingValidationError(field, missingMessage);
  }
  if (text.length > max) {
    throw new QuotingValidationError(field, `Tiene como máximo ${max} caracteres`);
  }
  return text;
}

export function validateMaterial(path: string, data: Partial<MaterialData>): MaterialData {
  if (data.unit !== 'KG' && data.unit !== 'M') {
    throw new QuotingValidationError(`${path}.unit`, 'Elegí la unidad de medida');
  }
  return {
    materialId: requireId(`${path}.materialId`, data.materialId, 'Elegí el material'),
    presentation: requireText(`${path}.presentation`, data.presentation, 100, 'Ingresá la presentación'),
    unit: data.unit,
    supplierId: requireId(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
    quantity: requireAmount(`${path}.quantity`, data.quantity, 'Ingresá la cantidad'),
    unitPrice: requireAmount(`${path}.unitPrice`, data.unitPrice, 'Ingresá el precio'),
  };
}

export function validateOwnProcess(path: string, data: Partial<OwnProcessData>): OwnProcessData {
  return {
    id: data.id,
    processTypeId: requireId(`${path}.processTypeId`, data.processTypeId, 'Elegí el tipo de proceso'),
    description: requireText(`${path}.description`, data.description, 300, 'Ingresá la descripción'),
    hoursPerUnit: requireAmount(`${path}.hoursPerUnit`, data.hoursPerUnit, 'Ingresá las horas por unidad'),
    hourlyRate: requireAmount(`${path}.hourlyRate`, data.hourlyRate, 'Ingresá el costo hora'),
  };
}

export function validateOutsourcedProcess(path: string, data: Partial<OutsourcedProcessData>): OutsourcedProcessData {
  return {
    id: data.id,
    name: requireText(`${path}.name`, data.name, 100, 'Ingresá el nombre'),
    description: requireText(`${path}.description`, data.description, 300, 'Ingresá la descripción'),
    supplierId: requireId(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
    totalCost: requireAmount(`${path}.totalCost`, data.totalCost, 'Ingresá el costo total'),
  };
}

export function validatePainting(path: string, data: Partial<PaintingData>): PaintingData {
  return {
    paintType: requireText(`${path}.paintType`, data.paintType, 100, 'Ingresá el tipo de pintura'),
    supplierId: requireId(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
    liters: requireAmount(`${path}.liters`, data.liters, 'Ingresá los litros'),
    pricePerLiter: requireAmount(`${path}.pricePerLiter`, data.pricePerLiter, 'Ingresá el precio por litro'),
    hoursPerUnit: requireAmount(`${path}.hoursPerUnit`, data.hoursPerUnit, 'Ingresá las horas por unidad'),
    hourlyRate: requireAmount(`${path}.hourlyRate`, data.hourlyRate, 'Ingresá el precio hora'),
  };
}

export function validateSparePart(path: string, data: Partial<SparePartData>): SparePartData {
  return {
    id: data.id,
    description: requireText(`${path}.description`, data.description, 200, 'Ingresá la descripción'),
    supplierId: requireId(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
    quantityPerUnit: requireAmount(`${path}.quantityPerUnit`, data.quantityPerUnit, 'Ingresá la cantidad por unidad'),
    unitPrice: requireAmount(`${path}.unitPrice`, data.unitPrice, 'Ingresá el precio unitario'),
  };
}
