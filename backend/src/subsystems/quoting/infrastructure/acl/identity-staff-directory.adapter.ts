import { Injectable } from '@nestjs/common';
import { GetEmployeeById } from '../../../identity/core/application/use-cases/get-employee-by-id.use-case';
import { GetUserById } from '../../../identity/core/application/use-cases/get-user-by-id.use-case';
import { StaffDirectory, StaffRef } from '../../core/domain/ports/staff-directory.port';

/** Los usuarios son de `identity`: el nombre sale del empleado del usuario. */
@Injectable()
export class IdentityStaffDirectoryAdapter extends StaffDirectory {
  constructor(
    private readonly getUserById: GetUserById,
    private readonly getEmployeeById: GetEmployeeById,
  ) {
    super();
  }

  async user(userId: number): Promise<StaffRef> {
    const user = await this.getUserById.execute(userId);
    const employee = await this.getEmployeeById.execute(user.getEmployeeId());
    return { id: userId, firstName: employee.getFirstName(), lastName: employee.getLastName() };
  }
}
