import { Injectable } from '@nestjs/common';
import { UserRepository } from '../../domain/ports/user.repository';
import { DeactivateUser } from './deactivate-user.use-case';

export const EMPLOYEE_DEACTIVATION_REASON = 'Baja del empleado';

/**
 * Baja en cascada (CU-08 Escenario 5, RN44). La baja de empleado (CU-48) tiene
 * que llamarlo **dentro de su misma transacción**: así, si el usuario no se
 * puede dar de baja (es el último administrador o es quien ejecuta la
 * operación), tampoco se da de baja el empleado.
 *
 * Sin usuario, o con uno ya dado de baja, no hace nada.
 */
@Injectable()
export class DeactivateEmployeeUser {
  constructor(
    private readonly users: UserRepository,
    private readonly deactivateUser: DeactivateUser,
  ) {}

  async execute(employeeId: number, authorUserId: number): Promise<void> {
    const user = await this.users.findByEmployeeId(employeeId);
    if (!user || !user.getActive()) return;

    await this.deactivateUser.execute({
      userId: user.getId() as number,
      reason: EMPLOYEE_DEACTIVATION_REASON,
      authorUserId,
    });
  }
}
