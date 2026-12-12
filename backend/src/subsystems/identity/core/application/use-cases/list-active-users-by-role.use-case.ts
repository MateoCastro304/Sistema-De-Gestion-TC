import { Injectable } from '@nestjs/common';
import { EmployeeRepository } from '../../domain/ports/employee.repository';
import { UserRepository } from '../../domain/ports/user.repository';
import type { Role } from '../../domain/value-objects/role.vo';
import type { UserFullName } from './find-user-full-name.use-case';

/**
 * Los usuarios con un rol que no están dados de baja (ni su empleado). Un
 * usuario bloqueado por intentos fallidos sigue activo y se incluye. Para otros
 * subsistemas: devuelve solo id, nombre y apellido.
 */
@Injectable()
export class ListActiveUsersByRole {
  constructor(
    private readonly users: UserRepository,
    private readonly employees: EmployeeRepository,
  ) {}

  async execute(role: Role): Promise<UserFullName[]> {
    const users = await this.users.findActiveByRole(role);
    const employees = await this.employees.findByIds(users.map((user) => user.getEmployeeId()));
    const byId = new Map(employees.map((employee) => [employee.getId(), employee]));

    return users.map((user) => {
      const employee = byId.get(user.getEmployeeId())!;
      return { id: user.getId()!, firstName: employee.getFirstName(), lastName: employee.getLastName() };
    });
  }
}
