import { PurchaseOrderInvalid, ValidationIssue } from '../errors/purchase-order-invalid.error';

export type PurchaseOrderType = 'FORMAL' | 'INFORMAL';

/** Los datos de la orden de compra tal como llegan. */
export type PurchaseOrderInput = {
  type: PurchaseOrderType;
  number: string | null;
  /** `YYYY-MM-DD`. */
  date: string | null;
  documentId: string | null;
  notes: string | null;
};

/** Lo que de la cotización y de los precios pactados condiciona la orden. */
export type PurchaseOrderRules = {
  /** `YYYY-MM-DD`; `null` si la cotización no se emitió. */
  quotedAt: string | null;
  /** La fecha del día, `YYYY-MM-DD`, en la zona del negocio. */
  today: string;
  /** Algún precio pactado difiere del cotizado. */
  priceAdjusted: boolean;
};

/**
 * Orden de compra con la que el cliente aprueba una cotización (RN33). Formal: con número y documento. Informal:
 * sin número (D-111), se identifica con una referencia interna que se arma con el código de la cotización. Cualquier
 * orden que exista en memoria es válida.
 */
export class PurchaseOrder {
  private constructor(
    private readonly type: PurchaseOrderType,
    private readonly number: string | null,
    private readonly date: string,
    private readonly documentId: string | null,
    private readonly notes: string | null,
  ) {}

  /** Valida todos los datos juntos y, si alguno no cumple, informa cada uno (escenarios 10, 13, 14 y 15). */
  static create(input: PurchaseOrderInput, rules: PurchaseOrderRules): PurchaseOrder {
    const number = PurchaseOrder.text(input.number);
    const notes = PurchaseOrder.text(input.notes);
    const issues: ValidationIssue[] = [];

    if (input.type === 'FORMAL' && number === null) {
      issues.push({ field: 'number', message: 'Ingresá el número de la orden de compra' });
    }
    if (input.type === 'INFORMAL' && number !== null) {
      issues.push({
        field: 'number',
        message: 'Una orden de compra informal no lleva número: se identifica con su referencia interna',
      });
    }
    if (input.date === null) {
      issues.push({ field: 'date', message: 'Ingresá la fecha de la orden de compra' });
    } else if (!PurchaseOrder.isRealDate(input.date) || !PurchaseOrder.isInRange(input.date, rules)) {
      issues.push({ field: 'date', message: PurchaseOrder.invalidDateMessage(rules) });
    }
    if (input.type === 'FORMAL' && input.documentId === null) {
      issues.push({ field: 'documentId', message: 'Adjuntá el documento de la orden de compra' });
    }
    if (rules.priceAdjusted && notes === null) {
      issues.push({
        field: 'notes',
        message: 'Ajustaste un precio: las observaciones son obligatorias para justificarlo',
      });
    }

    if (issues.length > 0 || input.date === null) {
      throw new PurchaseOrderInvalid(issues);
    }
    return new PurchaseOrder(input.type, number, input.date, input.documentId, notes);
  }

  /** Reconstruye una orden ya guardada: sus datos se validaron al registrarla. */
  static reconstruct(input: Omit<PurchaseOrderInput, 'date'> & { date: string }): PurchaseOrder {
    return new PurchaseOrder(input.type, input.number, input.date, input.documentId, input.notes);
  }

  /** La referencia con la que se la identifica: su número si es formal, `OCI-<código de la cotización>` si no. */
  reference(quotationCode: string): string {
    return this.number ?? `OCI-${quotationCode}`;
  }

  getType(): PurchaseOrderType {
    return this.type;
  }
  getNumber(): string | null {
    return this.number;
  }
  getDate(): string {
    return this.date;
  }
  getDocumentId(): string | null {
    return this.documentId;
  }
  getNotes(): string | null {
    return this.notes;
  }

  /** Sin espacios en los bordes; vacío o solo espacios cuenta como ausente. */
  private static text(value: string | null): string | null {
    const trimmed = value?.trim() ?? '';
    return trimmed === '' ? null : trimmed;
  }

  /** Una fecha `YYYY-MM-DD` que existe en el calendario: `2026-11-31` no. */
  private static isRealDate(date: string): boolean {
    const parsed = new Date(`${date}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  }

  /** Entre la emisión y el día de hoy, ambos inclusive. Sin emisión, solo se mira el tope. */
  private static isInRange(date: string, rules: PurchaseOrderRules): boolean {
    return date <= rules.today && (rules.quotedAt === null || date >= rules.quotedAt);
  }

  private static invalidDateMessage(rules: PurchaseOrderRules): string {
    return rules.quotedAt === null
      ? 'La fecha es inválida: no puede ser posterior a hoy'
      : `La fecha es inválida: tiene que estar entre el ${PurchaseOrder.display(rules.quotedAt)} (emisión de la cotización) y hoy`;
  }

  private static display(date: string): string {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }
}
