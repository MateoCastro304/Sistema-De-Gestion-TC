import { Injectable } from '@nestjs/common';
import { AssigneeDirectory, AssigneeProfile } from '../../../domain/ports/assignee-directory.port';

/** Los Encargados de Cotización activos, ordenados por nombre y apellido (D-66). */
@Injectable()
export class ListQuoteAssignees {
  constructor(private readonly assignees: AssigneeDirectory) {}

  async execute(): Promise<AssigneeProfile[]> {
    const active = await this.assignees.listActive();
    return [...active].sort(
      (a, b) => a.firstName.localeCompare(b.firstName, 'es') || a.lastName.localeCompare(b.lastName, 'es'),
    );
  }
}
