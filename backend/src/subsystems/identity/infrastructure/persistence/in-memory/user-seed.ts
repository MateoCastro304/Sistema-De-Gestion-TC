import { InMemoryEmployeeRepository } from './in-memory-employee.repository';
import { InMemoryUserRepository } from './in-memory-user.repository';
import { Employee } from '../../../core/domain/entities/employee.entity';
import { User } from '../../../core/domain/entities/user.entity';
import type { Role } from '../../../core/domain/value-objects/role.vo';

type SeedOptions = {
  firstName: string;
  roles?: Role[];
  userActive?: boolean;
  employeeActive?: boolean;
  locked?: boolean;
};

/** Un empleado con su usuario, en el estado que pida el test. */
export class UserSeed {
  readonly users = new InMemoryUserRepository();
  readonly employees = new InMemoryEmployeeRepository();
  private count = 0;

  async add(options: SeedOptions): Promise<number> {
    this.count += 1;
    const employee = await this.employees.save(
      Employee.create({
        firstName: options.firstName,
        lastName: 'Paz',
        dni: `3011122${this.count}`,
        position: 'EMPLOYEE',
      }),
    );
    const stored = await this.users.save(
      User.create({
        employeeId: employee.getId()!,
        username: `usuario${this.count}`,
        passwordHash: 'hash',
        roles: options.roles ?? ['EC'],
      }),
    );
    await this.users.save(
      User.reconstruct({
        id: stored.getId()!,
        employeeId: stored.getEmployeeId(),
        username: stored.getUsername(),
        passwordHash: stored.getPasswordHash(),
        roles: stored.getRoles(),
        active: options.userActive ?? true,
        employeeActive: options.employeeActive ?? true,
        locked: options.locked ?? false,
        lastAccessAt: null,
        createdByUserId: null,
        createdAt: stored.getCreatedAt(),
        updatedAt: stored.getUpdatedAt(),
      }),
    );
    return stored.getId()!;
  }
}
