import { Injectable } from '@nestjs/common';
import { FindUserFullName } from '../../../identity/core/application/use-cases/find-user-full-name.use-case';
import { StaffDirectory, StaffRef } from '../../core/domain/ports/staff-directory.port';

/** Los usuarios son de `identity`. */
@Injectable()
export class IdentityStaffDirectoryAdapter extends StaffDirectory {
  constructor(private readonly findUserFullName: FindUserFullName) {
    super();
  }

  async user(userId: number): Promise<StaffRef | null> {
    return await this.findUserFullName.execute(userId);
  }
}
