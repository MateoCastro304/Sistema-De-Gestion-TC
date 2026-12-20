import { StaffDirectory, StaffRef } from '../../../core/domain/ports/staff-directory.port';

/** Usuarios en memoria: el que no se agregó no existe. */
export class InMemoryStaffDirectory extends StaffDirectory {
  readonly users = new Map<number, StaffRef>();

  async user(userId: number): Promise<StaffRef | null> {
    return this.users.get(userId) ?? null;
  }
}
