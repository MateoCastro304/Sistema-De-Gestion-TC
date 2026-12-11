export type StaffRef = { id: number; firstName: string; lastName: string };

/** Los usuarios del sistema (el responsable de la cotización y el asignado a la solicitud), que son de `identity`. */
export abstract class StaffDirectory {
  abstract user(userId: number): Promise<StaffRef>;
}
