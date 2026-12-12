import { Manager } from '../entities/manager';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Filters for a paginated listing. Only page and limit are required; the rest
 * are optional and, when present, are AND-combined. An absent filter is
 * ignored.
 */
export type ManagerListParams = {
  page: number;
  limit: number;
  factoryId?: number;
  // Busca en nombre, apellido, mail y nombre de la fábrica, sin distinguir mayúsculas ni acentos.
  search?: string;
  // `true` suma los encargados dados de baja; por defecto, solo los activos.
  includeInactive: boolean;
};

/** Un encargado se identifica por su fábrica y su número dentro de ella. */
export type ManagerKey = {
  factoryId: number;
  managerId: number;
};

/** A page of managers together with the total count matching the filter. */
export type ManagerListResult = {
  items: Manager[];
  total: number;
};

// ---------------------------------------------------------------------------
// Port
// ---------------------------------------------------------------------------

/**
 * Persistence contract for the Manager aggregate. Declared as an abstract
 * class so it works as both the TypeScript type and the Nest DI token,
 * without pulling framework code into the domain. Implementations live in
 * the infrastructure layer.
 */
export abstract class ManagerRepository {
  abstract findAll(): Promise<Manager[]>;
  abstract findById(factoryId: number, id: number): Promise<Manager | null>;
  abstract save(manager: Manager): Promise<Manager>;
  abstract update(manager: Manager): Promise<void>;

  /**
   * Whether any ACTIVE manager of that factory already uses this mail (los dados de baja
   * se ignoran). excludeId
   * lets the update flow skip the record being modified.
   */
  abstract existsByMail(mail: string, factoryId: number, excludeId?: number): Promise<boolean>;

  /** Todos los encargados de la fábrica, activos o dados de baja. */
  abstract findByFactory(factoryId: number): Promise<Manager[]>;

  /** Cuántos encargados activos tiene cada fábrica; una sin encargados activos figura con 0. */
  abstract countActiveByFactories(factoryIds: readonly number[]): Promise<Map<number, number>>;

  abstract list(params: ManagerListParams): Promise<ManagerListResult>;

  /**
   * Todos los encargados, activos o dados de baja, cuyo nombre y apellido o cuyo
   * nombre de fábrica contienen el texto, sin distinguir mayúsculas ni acentos.
   */
  abstract findKeysByName(search: string): Promise<ManagerKey[]>;
}
