export type AssigneeProfile = {
  id: number;
  firstName: string;
  lastName: string;
};

/** Los usuarios a los que se les puede asignar una solicitud. */
export abstract class AssigneeDirectory {
  /** Los Encargados de Cotización activos. */
  abstract listActive(): Promise<AssigneeProfile[]>;

  /** Un usuario por id, aunque hoy ya no sea asignable. */
  abstract find(userId: number): Promise<AssigneeProfile | null>;
}
