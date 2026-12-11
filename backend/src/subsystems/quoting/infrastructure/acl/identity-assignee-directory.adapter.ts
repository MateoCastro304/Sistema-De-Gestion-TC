import { Injectable } from '@nestjs/common';
import { FindUserFullName } from '../../../identity/core/application/use-cases/find-user-full-name.use-case';
import { ListActiveUsersByRole } from '../../../identity/core/application/use-cases/list-active-users-by-role.use-case';
import { AssigneeDirectory, AssigneeProfile } from '../../core/domain/ports/assignee-directory.port';

/** Los asignables son los usuarios de `identity` con rol Encargado de Cotización. */
@Injectable()
export class IdentityAssigneeDirectoryAdapter extends AssigneeDirectory {
  constructor(
    private readonly listActiveUsersByRole: ListActiveUsersByRole,
    private readonly findUserFullName: FindUserFullName,
  ) {
    super();
  }

  listActive(): Promise<AssigneeProfile[]> {
    return this.listActiveUsersByRole.execute('EC');
  }

  find(userId: number): Promise<AssigneeProfile | null> {
    return this.findUserFullName.execute(userId);
  }
}
