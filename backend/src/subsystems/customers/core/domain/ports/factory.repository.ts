// Define QUÉ operaciones puede hacer el sistema con las fábricas, pero no define CÓMO se hacen.
import { Factory } from '../entities/factory';

export type FactoryListParams = {
  page: number;
  limit: number;
  categoryId?: number;
  // Busca en el nombre, el código y el CUIT, sin distinguir mayúsculas ni acentos (el CUIT, con o sin guiones).
  search?: string;
  // `true` suma las dadas de baja; por defecto, solo las activas.
  includeInactive: boolean;
};

export type FactoryListResult = {
  items: Factory[]; // Fábricas de la página, ordenadas por nombre
  total: number; // Cuántas hay en total con esos filtros
};

export abstract class FactoryRepository {
  abstract save(factory: Factory): Promise<Factory>;
  abstract findById(id: number): Promise<Factory | null>;
  /** La fábrica con ese CUIT (11 dígitos), esté activa o dada de baja. */
  abstract findByCuit(cuit: string): Promise<Factory | null>;
  abstract findAll(): Promise<Factory[]>;
  abstract update(factory: Factory): Promise<void>;

  /** Si alguna fábrica, activa o dada de baja, ya usa este código (RN01: no se reutiliza). */
  abstract existsByCode(code: string, excludeId?: number): Promise<boolean>;

  /** Si alguna fábrica, activa o dada de baja, ya usa este CUIT (D-81). */
  abstract existsByCuit(cuit: string, excludeId?: number): Promise<boolean>;

  /** Si alguna fábrica ACTIVA ya usa este nombre, sin distinguir mayúsculas ni acentos. */
  abstract existsByName(name: string, excludeId?: number): Promise<boolean>;

  abstract list(params: FactoryListParams): Promise<FactoryListResult>;
}
