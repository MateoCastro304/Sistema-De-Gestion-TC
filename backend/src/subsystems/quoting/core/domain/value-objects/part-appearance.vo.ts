import type { QuotationStatus } from '../entities/quotation.entity';

/** Lo que se lee de una aparición de una pieza en una cotización emitida. */
export type PartAppearanceRecord = {
  partId: number;
  quotation: {
    id: number;
    code: string;
    status: QuotationStatus;
    requestNumber: number;
    sequence: number;
    /** `YYYY-MM-DD`. */
    quotedAt: string;
    currency: string;
    exchangeRate: number;
    notes: string | null;
  };
  /** Del ítem que usa la pieza hasta el de primer nivel que lo contiene: uno solo si ya es de primer nivel. */
  lineage: { itemId: number; quantity: number }[];
  /** El ítem de primer nivel: su posición en la cotización y sus precios. */
  root: { position: number; unitPrice: number | null; agreedUnitPrice: number | null };
};

/**
 * Una aparición de una pieza en una cotización emitida, como ítem de primer nivel o como componente de un conjunto
 * (CU-16, RN08). La adjudicación y la posición son siempre las del ítem de primer nivel.
 */
export abstract class PartAppearance {
  protected constructor(protected readonly record: PartAppearanceRecord) {}

  static of(record: PartAppearanceRecord): PartAppearance {
    return record.lineage.length > 1 ? new ComponentAppearance(record) : new ItemAppearance(record);
  }

  abstract isComponent(): boolean;
  /** Las unidades de la pieza en esa cotización. */
  abstract getQuantity(): number;
  /** Precio unitario al cliente. Un componente no tiene. */
  abstract getUnitPrice(): number | null;

  getPartId(): number {
    return this.record.partId;
  }

  getQuotation(): PartAppearanceRecord['quotation'] {
    return this.record.quotation;
  }

  getItemId(): number {
    return this.record.lineage[0].itemId;
  }

  getRootItemId(): number {
    return this.record.lineage[this.record.lineage.length - 1].itemId;
  }

  getItemPosition(): number {
    return this.record.root.position;
  }

  /** Adjudicada si el ítem de primer nivel tiene precio pactado (RN34). */
  isAwarded(): boolean {
    return this.record.root.agreedUnitPrice !== null;
  }

  /**
   * De la más reciente a la más antigua por fecha de cotización. A igual fecha: la solicitud de número más alto y, dentro
   * de ella, la cotización de orden más alto. Dentro de una cotización, por posición del ítem de primer nivel.
   */
  compareTo(other: PartAppearance): number {
    const mine = this.record.quotation;
    const theirs = other.record.quotation;
    return (
      theirs.quotedAt.localeCompare(mine.quotedAt) ||
      theirs.requestNumber - mine.requestNumber ||
      theirs.sequence - mine.sequence ||
      this.getItemPosition() - other.getItemPosition() ||
      this.getItemId() - other.getItemId()
    );
  }
}

class ItemAppearance extends PartAppearance {
  constructor(record: PartAppearanceRecord) {
    super(record);
  }

  isComponent(): boolean {
    return false;
  }

  getQuantity(): number {
    return this.record.lineage[0].quantity;
  }

  getUnitPrice(): number | null {
    return this.record.root.unitPrice;
  }
}

class ComponentAppearance extends PartAppearance {
  constructor(record: PartAppearanceRecord) {
    super(record);
  }

  isComponent(): boolean {
    return true;
  }

  /** La cantidad efectiva: la suya por la de cada conjunto que lo contiene (RN46). */
  getQuantity(): number {
    return this.record.lineage.reduce((total, level) => total * level.quantity, 1);
  }

  getUnitPrice(): number | null {
    return null;
  }
}
