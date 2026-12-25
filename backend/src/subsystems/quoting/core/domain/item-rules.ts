import type { ErrorDetail } from '../../../../shared/domain/errors/error-detail';
import { QuotingValidationError } from './errors/quoting-validation.error';
import {
  ITEM_TYPES,
  ItemType,
  MaterialData,
  OutsourcedProcessData,
  OwnProcessData,
  PaintingData,
  SparePartData,
} from './value-objects/item-components.vo';

const AMOUNT_MESSAGE = 'Tiene que ser un número mayor a 0 (hasta dos decimales)';
const MAX_QUANTITY = 1_000_000;
const MAX_DELIVERY_DAYS = 365;

/**
 * Las reglas de los datos de un ítem: qué es válido y qué mensaje se informa en cada campo (contrato §3.13). Las usa
 * la entidad para validar y el DTO HTTP para rechazar un cuerpo mal formado antes de tocar nada, así hay una sola
 * fuente de cada regla.
 */
export class ItemRules {
  /** Un número mayor a 0 con hasta dos decimales (escenario 19). */
  static amount(field: string, value: unknown, missingMessage: string): number {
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
  static id(field: string, value: unknown, missingMessage: string): number {
    if (value === undefined || value === null) {
      throw new QuotingValidationError(field, missingMessage);
    }
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
      throw new QuotingValidationError(field, missingMessage);
    }
    return value;
  }

  /** Un texto no vacío de hasta `max` caracteres. */
  static text(field: string, value: unknown, max: number, missingMessage: string): string {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) {
      throw new QuotingValidationError(field, missingMessage);
    }
    if (text.length > max) {
      throw new QuotingValidationError(field, `Tiene como máximo ${max} caracteres`);
    }
    return text;
  }

  /** La unidad de medida del material. */
  static unit(field: string, value: unknown): 'KG' | 'M' {
    if (value !== 'KG' && value !== 'M') {
      throw new QuotingValidationError(field, 'Elegí la unidad de medida');
    }
    return value;
  }

  static material(path: string, data: Partial<MaterialData>): MaterialData {
    const unit = ItemRules.unit(`${path}.unit`, data.unit);
    return {
      materialId: ItemRules.id(`${path}.materialId`, data.materialId, 'Elegí el material'),
      presentation: ItemRules.text(`${path}.presentation`, data.presentation, 100, 'Ingresá la presentación'),
      unit,
      supplierId: ItemRules.id(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
      quantity: ItemRules.amount(`${path}.quantity`, data.quantity, 'Ingresá la cantidad'),
      unitPrice: ItemRules.amount(`${path}.unitPrice`, data.unitPrice, 'Ingresá el precio'),
    };
  }

  static ownProcess(path: string, data: Partial<OwnProcessData>): OwnProcessData {
    return {
      id: data.id,
      processTypeId: ItemRules.id(`${path}.processTypeId`, data.processTypeId, 'Elegí el tipo de proceso'),
      description: ItemRules.text(`${path}.description`, data.description, 300, 'Ingresá la descripción'),
      hoursPerUnit: ItemRules.amount(`${path}.hoursPerUnit`, data.hoursPerUnit, 'Ingresá las horas por unidad'),
      hourlyRate: ItemRules.amount(`${path}.hourlyRate`, data.hourlyRate, 'Ingresá el costo hora'),
    };
  }

  static outsourcedProcess(path: string, data: Partial<OutsourcedProcessData>): OutsourcedProcessData {
    return {
      id: data.id,
      name: ItemRules.text(`${path}.name`, data.name, 100, 'Ingresá el nombre'),
      description: ItemRules.text(`${path}.description`, data.description, 300, 'Ingresá la descripción'),
      supplierId: ItemRules.id(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
      totalCost: ItemRules.amount(`${path}.totalCost`, data.totalCost, 'Ingresá el costo total'),
    };
  }

  /** La pintura informa de una vez todos los campos que faltan o no cumplen. */
  static painting(path: string, data: Partial<PaintingData>): PaintingData {
    const invalid: ErrorDetail[] = [];
    const read = <T>(rule: () => T): T => {
      try {
        return rule();
      } catch (error) {
        if (!(error instanceof QuotingValidationError)) throw error;
        invalid.push(...error.details);
        return undefined as T;
      }
    };
    const painting: PaintingData = {
      paintType: read(() => ItemRules.text(`${path}.paintType`, data.paintType, 100, 'Ingresá el tipo de pintura')),
      supplierId: read(() => ItemRules.id(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor')),
      liters: read(() => ItemRules.amount(`${path}.liters`, data.liters, 'Ingresá los litros')),
      pricePerLiter: read(() =>
        ItemRules.amount(`${path}.pricePerLiter`, data.pricePerLiter, 'Ingresá el precio por litro'),
      ),
      hoursPerUnit: read(() =>
        ItemRules.amount(`${path}.hoursPerUnit`, data.hoursPerUnit, 'Ingresá las horas por unidad'),
      ),
      hourlyRate: read(() => ItemRules.amount(`${path}.hourlyRate`, data.hourlyRate, 'Ingresá el precio hora')),
    };
    if (invalid.length > 0) {
      throw new QuotingValidationError(invalid[0].field, invalid[0].message, invalid);
    }
    return painting;
  }

  static sparePart(path: string, data: Partial<SparePartData>): SparePartData {
    return {
      id: data.id,
      description: ItemRules.text(`${path}.description`, data.description, 200, 'Ingresá la descripción'),
      supplierId: ItemRules.id(`${path}.supplierId`, data.supplierId, 'Elegí el proveedor'),
      quantityPerUnit: ItemRules.amount(
        `${path}.quantityPerUnit`,
        data.quantityPerUnit,
        'Ingresá la cantidad por unidad',
      ),
      unitPrice: ItemRules.amount(`${path}.unitPrice`, data.unitPrice, 'Ingresá el precio unitario'),
    };
  }

  static type(raw: unknown): ItemType {
    if (!ITEM_TYPES.includes(raw as ItemType)) {
      throw new QuotingValidationError('type', 'Elegí el tipo de ítem');
    }
    return raw as ItemType;
  }

  static quantityPerAssembly(raw: unknown): number {
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1) {
      throw new QuotingValidationError(
        'quantityPerAssembly',
        'La cantidad por conjunto tiene que ser un número entero mayor a 0',
      );
    }
    if (raw > MAX_QUANTITY) {
      throw new QuotingValidationError('quantityPerAssembly', 'La cantidad por conjunto puede ser de hasta 1.000.000');
    }
    return raw;
  }

  static description(raw: unknown): string {
    return ItemRules.text('description', raw, 300, 'Ingresá la descripción del ítem');
  }

  static quantity(raw: unknown): number {
    if (raw === undefined || raw === null) {
      throw new QuotingValidationError('quantity', 'Ingresá la cantidad');
    }
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > MAX_QUANTITY) {
      throw new QuotingValidationError('quantity', 'La cantidad tiene que ser un número entero mayor a 0');
    }
    return raw;
  }

  static deliveryDays(raw: unknown): number {
    if (raw === undefined || raw === null) {
      throw new QuotingValidationError('deliveryDays', 'Ingresá el plazo de entrega');
    }
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > MAX_DELIVERY_DAYS) {
      throw new QuotingValidationError(
        'deliveryDays',
        'El plazo de entrega tiene que ser un número entero de días hábiles mayor a 0',
      );
    }
    return raw;
  }
}
