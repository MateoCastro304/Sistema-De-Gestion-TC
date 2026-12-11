import { Injectable } from '@nestjs/common';
import { EmployeeRepository } from '../../domain/ports/employee.repository';
import { UserRepository } from '../../domain/ports/user.repository';

export type UserFullName = {
  id: number;
  firstName: string;
  lastName: string;
};

/**
 * Nombre y apellido de un usuario, esté activo o dado de baja: lo que ya quedó
 * a su nombre se sigue mostrando. Para otros subsistemas.
 */
@Injectable()
export class FindUserFullName {
  constructor(
    private readonly users: UserRepository,
    private readonly employees: EmployeeRepository,
  ) {}

  /** `null` si el usuario no existe. */
  async execute(userId: number): Promise<UserFullName | null> {
    const user = await this.users.findById(userId);
    if (!user) {
      return null;
    }
    const employee = await this.employees.findById(user.getEmployeeId());
    return employee && { id: userId, firstName: employee.getFirstName(), lastName: employee.getLastName() };
  }
}
