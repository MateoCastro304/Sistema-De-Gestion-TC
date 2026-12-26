import { PartKey } from '../value-objects/part-key.vo';
import { InternalCode } from '../value-objects/internal-code.vo';
import { PartValidationError } from '../errors/part-validation.error';
import { PartAlreadyExists } from '../errors/part-already-exists.error';
import { PartDrawingExists } from '../errors/part-drawing-exists.error';

const MAX_DRAWING_NUMBER_LENGTH = 60;
const MAX_REVISION_LENGTH = 20;
const MAX_VARIANT_LENGTH = 500;
const MAX_NAME_LENGTH = 120;

/** Cómo se registra una pieza nueva. `EXISTING` no crea nada: lo resuelve el caso de uso. */
export type NewPartMode = 'NEW' | 'NEW_REVISION' | 'NEW_VARIANT' | 'NEW_WITHOUT_DRAWING';

export type PartRegistration = {
  mode: NewPartMode;
  factoryId: number;
  /** Código de la fábrica, para el código interno de las piezas sin plano. */
  factoryCode: string;
  drawingNumber?: string | null;
  revision?: string | null;
  variant?: string | null;
  name?: string | null;
  createdByUserId: number;
  now: Date;
};

/** Lo que el caso de uso lee antes de registrar. */
export type PartRegistrationContext = {
  /** Piezas de la fábrica con el mismo plano (por clave), de cualquier revisión o variante. */
  sameDrawing: Part[];
  /** Correlativo siguiente de las piezas sin plano de la fábrica. */
  nextInternalSequence: number;
};

/**
 * Identidad de una pieza de una fábrica cliente (RN06, RN07). Con plano: número, revisión y variante, únicos por
 * fábrica. Sin plano: código interno. Una revisión o variante nueva es otra pieza con el mismo número de plano.
 */
export class Part {
  private constructor(
    private readonly _id: number | null,
    private readonly _factoryId: number,
    private readonly _drawingNumber: string | null,
    private readonly _drawingKey: PartKey | null,
    private readonly _revision: string | null,
    private readonly _revisionKey: PartKey,
    private readonly _variant: string | null,
    private readonly _variantKey: PartKey,
    private readonly _internalCode: InternalCode | null,
    private readonly _name: string,
    private readonly _createdByUserId: number,
    private readonly _createdAt: Date,
  ) {}

  /** Registra una pieza nueva según su modo, contra las piezas que la fábrica ya tiene con ese plano. */
  static register(input: PartRegistration, context: PartRegistrationContext): Part {
    const name = Part.requireName(input.name);

    if (input.mode === 'NEW_WITHOUT_DRAWING') {
      return new Part(
        null,
        input.factoryId,
        null,
        null,
        null,
        PartKey.of(null),
        null,
        PartKey.of(null),
        InternalCode.create(input.factoryCode, context.nextInternalSequence),
        name,
        input.createdByUserId,
        input.now,
      );
    }

    const drawingNumber = Part.requireDrawingNumber(input.drawingNumber);
    const revision = Part.optionalText('part.revision', input.revision, MAX_REVISION_LENGTH);
    const variant = input.mode === 'NEW_VARIANT' ? Part.requireVariant(input.variant) : null;

    const revisionKey = PartKey.of(revision);
    const variantKey = PartKey.of(variant);
    const sameRevision = context.sameDrawing.filter((part) => part._revisionKey.equals(revisionKey));
    const exact = sameRevision.some((part) => part._variantKey.equals(variantKey));

    if (input.mode === 'NEW_VARIANT' && sameRevision.length === 0) {
      throw new PartValidationError(
        'part.mode',
        'No hay una pieza con ese plano y revisión en la fábrica: no corresponde una variante.',
      );
    }
    if (exact) {
      throw new PartAlreadyExists();
    }
    if (input.mode === 'NEW' && context.sameDrawing.length > 0) {
      throw new PartDrawingExists();
    }

    return new Part(
      null,
      input.factoryId,
      drawingNumber,
      PartKey.of(drawingNumber),
      revision,
      revisionKey,
      variant,
      variantKey,
      null,
      name,
      input.createdByUserId,
      input.now,
    );
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(props: {
    id: number;
    factoryId: number;
    drawingNumber: string | null;
    drawingKey: string | null;
    revision: string | null;
    revisionKey: string;
    variant: string | null;
    variantKey: string;
    internalCode: string | null;
    internalSequence: number | null;
    name: string;
    createdByUserId: number;
    createdAt: Date;
  }): Part {
    const code =
      props.internalCode === null || props.internalSequence === null
        ? null
        : InternalCode.create(props.internalCode.slice(0, props.internalCode.lastIndexOf('-')), props.internalSequence);
    return new Part(
      props.id,
      props.factoryId,
      props.drawingNumber,
      props.drawingKey === null ? null : PartKey.of(props.drawingKey),
      props.revision,
      PartKey.of(props.revisionKey),
      props.variant,
      PartKey.of(props.variantKey),
      code,
      props.name,
      props.createdByUserId,
      props.createdAt,
    );
  }

  hasDrawing(): boolean {
    return this._drawingNumber !== null;
  }

  belongsToFactory(factoryId: number): boolean {
    return this._factoryId === factoryId;
  }

  /** Si es la pieza sin plano de ese código interno, comparado completo y como un número de plano (RN06). */
  hasInternalCode(key: PartKey): boolean {
    return this._internalCode !== null && PartKey.of(this._internalCode.getValue()).equals(key);
  }

  getId(): number | null {
    return this._id;
  }
  getFactoryId(): number {
    return this._factoryId;
  }
  getDrawingNumber(): string | null {
    return this._drawingNumber;
  }
  getDrawingKey(): string | null {
    return this._drawingKey === null ? null : this._drawingKey.getValue();
  }
  getRevision(): string | null {
    return this._revision;
  }
  getRevisionKey(): string {
    return this._revisionKey.getValue();
  }
  getVariant(): string | null {
    return this._variant;
  }
  getVariantKey(): string {
    return this._variantKey.getValue();
  }
  getInternalCode(): string | null {
    return this._internalCode === null ? null : this._internalCode.getValue();
  }
  getInternalSequence(): number | null {
    return this._internalCode === null ? null : this._internalCode.getSequence();
  }
  getName(): string {
    return this._name;
  }
  getCreatedByUserId(): number {
    return this._createdByUserId;
  }
  getCreatedAt(): Date {
    return this._createdAt;
  }

  private static requireName(raw: string | null | undefined): string {
    const name = (raw ?? '').trim();
    if (!name) {
      throw new PartValidationError('part.name', 'Ingresá el nombre de la pieza');
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new PartValidationError('part.name', `El nombre tiene como máximo ${MAX_NAME_LENGTH} caracteres`);
    }
    return name;
  }

  private static requireDrawingNumber(raw: string | null | undefined): string {
    const drawingNumber = (raw ?? '').trim();
    if (!drawingNumber) {
      throw new PartValidationError(
        'part.drawingNumber',
        'Ingresá el número de plano o indicá que la pieza no tiene plano',
      );
    }
    if (drawingNumber.length > MAX_DRAWING_NUMBER_LENGTH) {
      throw new PartValidationError(
        'part.drawingNumber',
        `El número de plano tiene como máximo ${MAX_DRAWING_NUMBER_LENGTH} caracteres`,
      );
    }
    return drawingNumber;
  }

  private static requireVariant(raw: string | null | undefined): string {
    const variant = (raw ?? '').trim();
    if (!variant) {
      throw new PartValidationError(
        'part.variant',
        'Describí en qué se diferencia la variante: sin esa descripción no se puede registrar',
      );
    }
    if (variant.length > MAX_VARIANT_LENGTH) {
      throw new PartValidationError('part.variant', `La variante tiene como máximo ${MAX_VARIANT_LENGTH} caracteres`);
    }
    return variant;
  }

  private static optionalText(field: string, raw: string | null | undefined, max: number): string | null {
    const text = (raw ?? '').trim();
    if (!text) return null;
    if (text.length > max) {
      throw new PartValidationError(field, `Tiene como máximo ${max} caracteres`);
    }
    return text;
  }
}
