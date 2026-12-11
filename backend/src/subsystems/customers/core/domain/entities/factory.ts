import { FactoryId } from '../value-objects/factory-id';
import { CategoryId } from '../value-objects/category-id';
import { FactoryCode } from '../value-objects/factory-code.vo';
import { Deactivation } from '../value-objects/deactivation.vo';
import { Cuit } from '../../../../../shared/domain/cuit';
import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';
import { FactoryValidationError } from '../errors/factory-validation.error';
import { FactoryInactive } from '../errors/factory-inactive.error';
import { FactoryCodeTaken } from '../errors/factory-code-taken.error';

const MAX_NAME_LENGTH = 100;
const MAX_ADDRESS_LENGTH = 200;
const MAX_PAYMENT_TERMS_LENGTH = 200;

/** Lo que se puede cambiar de una fábrica activa. El código no se modifica (RN01). `undefined` = no cambia. */
export type FactoryChanges = {
  name?: string;
  cuit?: string | null;
  address?: string | null;
  paymentTerms?: string | null;
  categoryId?: number;
};

/** Los datos con los que se reactiva una fábrica dada de baja: los del alta, porque reemplazan a los anteriores. */
export type FactoryReactivationData = {
  code: string;
  name: string;
  address: string | null;
  paymentTerms: string | null;
  categoryId: number;
};

export class Factory {
  private constructor(
    private readonly _id: FactoryId | null,
    private readonly _code: FactoryCode, // inmutable (RN01)
    private _cuit: Cuit | null,
    private _name: string,
    private _address: string | null,
    private _paymentTerms: string | null,
    private _categoryId: CategoryId, // Rubro
    private _active: boolean,
    private _deactivation: Deactivation | null,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
  ) {}

  // CREATE

  static create(props: {
    code: string;
    cuit: string | null;
    name: string;
    address: string | null;
    paymentTerms: string | null;
    categoryId: number;
    now: Date;
  }): Factory {
    return new Factory(
      null,
      FactoryCode.create(props.code),
      Factory.toCuit(props.cuit),
      Factory.requireName(props.name),
      Factory.optionalText('address', props.address, MAX_ADDRESS_LENGTH),
      Factory.optionalText('paymentTerms', props.paymentTerms, MAX_PAYMENT_TERMS_LENGTH),
      Factory.toCategoryId(props.categoryId),
      true,
      null,
      props.now,
      props.now,
    );
  }

  /** Rehidrata desde la base, sin revalidar lo que ya está guardado. */
  static reconstruct(props: {
    id: number;
    code: string;
    cuit: string | null;
    name: string;
    address: string | null;
    paymentTerms: string | null;
    categoryId: number;
    active: boolean;
    deactivation: Deactivation | null;
    createdAt: Date;
    updatedAt: Date;
  }): Factory {
    return new Factory(
      FactoryId.create(props.id),
      FactoryCode.create(props.code),
      props.cuit === null ? null : Cuit.create(props.cuit),
      props.name,
      props.address,
      props.paymentTerms,
      CategoryId.create(props.categoryId),
      props.active,
      props.deactivation,
      props.createdAt,
      props.updatedAt,
    );
  }

  // OPERATIONS

  /** Modifica una fábrica activa: valida todo antes de asignar, para no dejarla a medio modificar. */
  modify(changes: FactoryChanges, now: Date): void {
    this.assertActive();

    const name = changes.name === undefined ? this._name : Factory.requireName(changes.name);
    const cuit = changes.cuit === undefined ? this._cuit : Factory.toCuit(changes.cuit);
    const address =
      changes.address === undefined
        ? this._address
        : Factory.optionalText('address', changes.address, MAX_ADDRESS_LENGTH);
    const paymentTerms =
      changes.paymentTerms === undefined
        ? this._paymentTerms
        : Factory.optionalText('paymentTerms', changes.paymentTerms, MAX_PAYMENT_TERMS_LENGTH);
    const categoryId = changes.categoryId === undefined ? this._categoryId : Factory.toCategoryId(changes.categoryId);

    this._name = name;
    this._cuit = cuit;
    this._address = address;
    this._paymentTerms = paymentTerms;
    this._categoryId = categoryId;
    this._updatedAt = now;
  }

  /** Baja lógica (CU-61). Una fábrica dada de baja no se vuelve a dar de baja. */
  deactivate(deactivation: Deactivation): void {
    this.assertActive();
    this._active = false;
    this._deactivation = deactivation;
    this._updatedAt = deactivation.getAt();
  }

  /**
   * Reactiva una fábrica dada de baja con los datos del alta. El código tiene que ser el suyo; el CUIT se
   * conserva (por él se la encontró). Lo que no llega queda vacío.
   */
  reactivate(data: FactoryReactivationData, now: Date): void {
    if (this._active) {
      throw new DomainValidationError('La fábrica ya está activa');
    }
    if (!FactoryCode.create(data.code).equals(this._code)) {
      throw new FactoryCodeTaken('El código no coincide con el de la fábrica dada de baja');
    }

    const name = Factory.requireName(data.name);
    const address = Factory.optionalText('address', data.address, MAX_ADDRESS_LENGTH);
    const paymentTerms = Factory.optionalText('paymentTerms', data.paymentTerms, MAX_PAYMENT_TERMS_LENGTH);
    const categoryId = Factory.toCategoryId(data.categoryId);

    this._name = name;
    this._address = address;
    this._paymentTerms = paymentTerms;
    this._categoryId = categoryId;
    this._active = true;
    this._deactivation = null;
    this._updatedAt = now;
  }

  // VALIDATION

  /** Rechaza la operación si la fábrica está dada de baja. */
  assertActive(): void {
    if (!this._active) {
      throw new FactoryInactive(this.getId());
    }
  }

  /** Un rubro que no es un identificador válido se informa como dato inválido, no como error interno. */
  private static toCategoryId(value: number): CategoryId {
    try {
      return CategoryId.create(value);
    } catch {
      throw new FactoryValidationError('categoryId', 'Elegí un rubro activo');
    }
  }

  private static requireName(name: string): string {
    const normalized = name?.trim() ?? '';
    if (!normalized) {
      throw new FactoryValidationError('legalName', 'Ingresá el nombre de la fábrica');
    }
    if (normalized.length > MAX_NAME_LENGTH) {
      throw new FactoryValidationError('legalName', `Hasta ${MAX_NAME_LENGTH} caracteres`);
    }
    return normalized;
  }

  private static optionalText(field: string, value: string | null, maxLength: number): string | null {
    const normalized = value?.trim() || null;
    if (normalized !== null && normalized.length > maxLength) {
      throw new FactoryValidationError(field, `Hasta ${maxLength} caracteres`);
    }
    return normalized;
  }

  /** CUIT opcional: vacío o `null` es "sin CUIT". Cualquier otro valor tiene que ser un CUIT válido. */
  private static toCuit(raw: string | null): Cuit | null {
    const trimmed = raw?.trim();
    if (!trimmed) {
      return null;
    }
    try {
      return Cuit.create(trimmed);
    } catch (error) {
      if (error instanceof DomainValidationError) {
        throw new FactoryValidationError('cuit', 'El formato debe ser XX-XXXXXXXX-X');
      }
      throw error;
    }
  }

  // GETTERS

  getId(): number | null {
    return this._id ? this._id.getValue() : null;
  }
  getCode(): string {
    return this._code.getValue();
  }
  /** Los 11 dígitos, sin guiones; `null` si no tiene CUIT. */
  getCuit(): string | null {
    return this._cuit ? this._cuit.getCuitValue() : null;
  }
  getName(): string {
    return this._name;
  }
  getAddress(): string | null {
    return this._address;
  }
  getPaymentTerms(): string | null {
    return this._paymentTerms;
  }
  getCategoryId(): number {
    return this._categoryId.getValue();
  }
  isActive(): boolean {
    return this._active;
  }
  /** Los datos de la baja; `null` si está activa (o si se dio de baja antes de que se guardaran). */
  getDeactivation(): Deactivation | null {
    return this._deactivation;
  }
  getCreatedAt(): Date {
    return this._createdAt;
  }
  getUpdatedAt(): Date {
    return this._updatedAt;
  }
}
