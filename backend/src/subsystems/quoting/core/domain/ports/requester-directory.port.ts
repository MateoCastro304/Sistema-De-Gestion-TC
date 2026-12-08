export type ManagerRef = { factoryId: number; id: number; firstName: string; lastName: string | null };
export type FactoryRef = { id: number; legalName: string; code: string; paymentTerms: string | null };

/** El encargado y la fábrica que pidieron la cotización, que son de otro subsistema (`customers`). */
export abstract class RequesterDirectory {
  abstract manager(factoryId: number, managerId: number): Promise<ManagerRef>;
  abstract factory(factoryId: number): Promise<FactoryRef>;
}
