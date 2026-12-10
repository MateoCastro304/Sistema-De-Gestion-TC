export type ManagerRef = { factoryId: number; id: number; firstName: string; lastName: string | null };
export type FactoryRef = { id: number; legalName: string; code: string; paymentTerms: string | null };

export type FactoryProfile = {
  id: number;
  legalName: string;
  code: string;
  cuit: string | null;
  categoryName: string;
  paymentTerms: string | null;
  active: boolean;
};

export type ManagerProfile = {
  id: number;
  firstName: string;
  lastName: string | null;
  mail: string | null;
  phone: string | null;
  active: boolean;
};

export type RequesterProfile = {
  factory: FactoryProfile;
  /** `null` si la fábrica no tiene un encargado con ese identificador. */
  manager: ManagerProfile | null;
};

/** Un encargado cliente, identificado por su fábrica y su número dentro de ella. */
export type RequesterKey = {
  factoryId: number;
  managerId: number;
};

/** Los datos vigentes del cliente que pide cotizaciones, que son de otro subsistema (`customers`). */
export abstract class RequesterDirectory {
  /** `null` si la fábrica no existe. Incluye fábricas y encargados dados de baja. */
  abstract find(factoryId: number, managerId: number): Promise<RequesterProfile | null>;

  /**
   * Los encargados cuyo nombre y apellido o cuya fábrica contienen el texto, sin
   * distinguir mayúsculas ni acentos. Incluye a los dados de baja.
   */
  abstract findMatching(search: string): Promise<RequesterKey[]>;

  /** El encargado de la fábrica. Falla si no existe. */
  abstract manager(factoryId: number, managerId: number): Promise<ManagerRef>;

  /** La fábrica. Falla si no existe. */
  abstract factory(factoryId: number): Promise<FactoryRef>;
}
