import { ManagerId } from '../value-objects/manager-id';
import { FactoryId } from '../value-objects/factory-id';
import { Mail } from '../../../../../shared/domain/mail';
import { Phone } from '../../../../../shared/domain/phone';
import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';
import { Deactivation } from '../value-objects/deactivation.vo';
import { ManagerValidationError } from '../errors/manager-validation.error';
import { ManagerInactive } from '../errors/manager-inactive.error';

export class Manager {
  private constructor(
    private readonly _id: ManagerId | null,
    private _name: string,
    private _lastName: string | null,
    private _phone: string | null,
    private _mail: Mail | null,
    private _factoryId: FactoryId, // Fabrica asociada
    private _active: boolean,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
    private _deactivation: Deactivation | null = null,
  ) {}

  // OPERATIONS

  // CREATE
  static create(
    name: string,
    lastName: string | null,
    phone: string | null,
    mail: string | null,
    factoryId: number,
  ): Manager {
    const normalizedName = Manager.requireName(name);
    const normalizedPhone = Manager.toPhone(phone);
    const normalizedMail = Manager.toMail(mail);
    Manager.assertHasContact(normalizedPhone, normalizedMail);

    const now = new Date();

    return new Manager(
      null,
      normalizedName,
      Manager.optionalText(lastName),
      normalizedPhone,
      normalizedMail,
      FactoryId.create(factoryId),
      true,
      now,
      now,
    );
  }

  static reconstruct(
    id: number,
    name: string,
    lastName: string | null,
    phone: string | null,
    mail: string | null,
    factoryId: number,
    active: boolean,
    createdAt: Date = new Date(),
    updatedAt: Date = new Date(),
    deactivation: Deactivation | null = null,
  ): Manager {
    return new Manager(
      ManagerId.create(id),
      name,
      Manager.optionalText(lastName),
      Manager.optionalText(phone),
      Manager.toMail(mail),
      FactoryId.create(factoryId),
      active,
      createdAt,
      updatedAt,
      deactivation,
    );
  }

  // UPDATE: valida todo antes de asignar, para no dejar el objeto a medio modificar.
  update(name: string, lastName: string | null, phone: string | null, mail: string | null, factoryId: number): void {
    const normalizedName = Manager.requireName(name);
    const normalizedLastName = Manager.optionalText(lastName);
    const normalizedPhone = Manager.toPhone(phone);
    const normalizedMail = Manager.toMail(mail);
    const normalizedFactoryId = FactoryId.create(factoryId);
    Manager.assertHasContact(normalizedPhone, normalizedMail);

    this._name = normalizedName;
    this._lastName = normalizedLastName;
    this._phone = normalizedPhone;
    this._mail = normalizedMail;
    this._factoryId = normalizedFactoryId;
    this._updatedAt = new Date();
  }

  // DELETE (baja logica): guarda la fecha, el motivo y el responsable.
  deactivate(deactivation: Deactivation): void {
    if (!this._active) {
      throw new ManagerInactive();
    }
    this._active = false;
    this._deactivation = deactivation;
    this._updatedAt = deactivation.getAt();
  }

  /**
   * Baja que acompaña a la de su fábrica (RN01): mismo instante y responsable, con el motivo fijo. Un encargado
   * que ya estaba de baja la conserva tal cual. Devuelve si lo dio de baja.
   */
  deactivateWithFactory(factoryDeactivation: Deactivation): boolean {
    if (!this._active) {
      return false;
    }
    this.deactivate(Deactivation.cascadeOf(factoryDeactivation));
    return true;
  }

  /**
   * Vuelve a estar activo solo si se dio de baja junto con su fábrica, en esa baja. Los dados de baja por
   * separado, o en una baja anterior de la fábrica, siguen inactivos. Devuelve si lo reactivó.
   */
  reactivateWithFactory(factoryDeactivation: Deactivation, now: Date): boolean {
    if (this._active || !this._deactivation?.wasCausedBy(factoryDeactivation)) {
      return false;
    }
    this._active = true;
    this._deactivation = null;
    this._updatedAt = now;
    return true;
  }

  // VALIDATION HELPERS

  private static requireName(name: string): string {
    const normalized = name.trim();
    if (!normalized) {
      throw new ManagerValidationError('firstName', 'Ingresá el nombre del encargado');
    }
    return normalized;
  }

  private static optionalText(value: string | null): string | null {
    return value?.trim() || null;
  }

  private static toMail(mail: string | null): Mail | null {
    const trimmed = mail?.trim();
    if (!trimmed) return null;
    try {
      return Mail.create(trimmed);
    } catch (error) {
      if (error instanceof DomainValidationError) {
        throw new ManagerValidationError('mail', 'El email no tiene un formato válido');
      }
      throw error;
    }
  }

  // El teléfono se valida y se guarda normalizado (sin separadores). Sólo al
  // crear o modificar: reconstruct() no revalida lo que ya está en la base.
  private static toPhone(phone: string | null): string | null {
    const trimmed = phone?.trim();
    if (!trimmed) return null;
    try {
      return Phone.create(trimmed).getValue();
    } catch (error) {
      if (error instanceof DomainValidationError) {
        throw new ManagerValidationError('phone', 'El teléfono no es válido: usá entre 8 y 15 dígitos');
      }
      throw error;
    }
  }

  // Regla de negocio: el informe se envía por mail o por teléfono, hace falta al menos uno.
  private static assertHasContact(phone: string | null, mail: Mail | null): void {
    if (!phone && !mail) {
      throw new ManagerValidationError('mail', 'Ingresá al menos un email o un teléfono');
    }
  }

  // CHANGE METHODS

  setName(name: string): void {
    this._name = Manager.requireName(name);
  }

  setLastName(lastName: string | null): void {
    this._lastName = Manager.optionalText(lastName);
  }

  setMail(mail: string | null): void {
    const normalizedMail = Manager.toMail(mail);
    Manager.assertHasContact(this._phone, normalizedMail);
    this._mail = normalizedMail;
  }

  setPhone(phone: string | null): void {
    const normalizedPhone = Manager.toPhone(phone);
    Manager.assertHasContact(normalizedPhone, this._mail);
    this._phone = normalizedPhone;
  }

  setFactoryId(factoryId: number): void {
    this._factoryId = FactoryId.create(factoryId);
  }

  // GETTERS
  getId(): number | null {
    return this._id ? this._id.getValue() : null;
  }
  getName(): string {
    return this._name;
  }
  getLastName(): string | null {
    return this._lastName;
  }
  getPhone(): string | null {
    return this._phone;
  }
  getMail(): string | null {
    return this._mail ? this._mail.getValue() : null;
  }
  getFactoryId(): number {
    return this._factoryId.getValue();
  }
  isActive(): boolean {
    return this._active;
  }
  /** Los datos de la baja; `null` si está activo (o si se dio de baja antes de que se guardaran). */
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
