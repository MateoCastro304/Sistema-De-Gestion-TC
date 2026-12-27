export type StaffRef = { id: number; firstName: string; lastName: string };

/** Los usuarios que figuran en el historial. Son de otro subsistema (`identity`). */
export abstract class StaffDirectory {
  /** Esté activo o dado de baja. `null` si no existe. */
  abstract user(userId: number): Promise<StaffRef | null>;
}
