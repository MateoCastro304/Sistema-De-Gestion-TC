export type FactoryProfile = {
  id: number;
  legalName: string;
  /** Siempre `null` hasta que el fix de fábricas agregue la columna (DOC-23). */
  code: string | null;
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

/** Los datos vigentes del cliente que pide cotizaciones. */
export abstract class RequesterDirectory {
  /** `null` si la fábrica no existe. Incluye fábricas y encargados dados de baja. */
  abstract find(factoryId: number, managerId: number): Promise<RequesterProfile | null>;
}
