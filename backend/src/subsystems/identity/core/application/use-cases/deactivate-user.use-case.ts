import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { LastAdmin } from '../../domain/errors/last-admin.error';
import { SelfDeactivation } from '../../domain/errors/self-deactivation.error';
import { UserNotFound } from '../../domain/errors/user-not-found.error';
import { UserRepository } from '../../domain/ports/user.repository';

export type DeactivateUserInput = {
  userId: number;
  reason: string;
  /** El usuario de la sesión que ejecuta la baja. */
  authorUserId: number;
};

/**
 * Baja lógica de un usuario (CU-08): queda inactivo y se le cierran las sesiones
 * abiertas. No se borra nada, así los registros que generó lo siguen
 * referenciando, y su empleado no cambia.
 */
@Injectable()
export class DeactivateUser {
  constructor(
    private readonly users: UserRepository,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute({ userId, reason, authorUserId }: DeactivateUserInput): Promise<void> {
    // Las validaciones van dentro de la transacción: dos bajas simultáneas de
    // los dos últimos administradores pasarían ambas si se leyera antes.
    await this.transactions.runInTransaction(async () => {
      // Primero el bloqueo, así lo que se lee después no cambia hasta confirmar.
      const otherActiveAdmins = await this.users.lockAndCountOtherActiveAdmins(userId);

      const user = await this.users.findById(userId);
      if (!user) throw new UserNotFound(userId);

      const now = this.clock.now();
      user.deactivate({ reason, byUserId: authorUserId, at: now });

      // El orden importa: el único administrador que intenta darse de baja
      // tiene que enterarse de que es el último (Escenario 3).
      if (user.isAdmin() && otherActiveAdmins === 0) throw new LastAdmin(userId);
      if (userId === authorUserId) throw new SelfDeactivation(userId);

      await this.users.deactivate(user, now);
    });
  }
}
