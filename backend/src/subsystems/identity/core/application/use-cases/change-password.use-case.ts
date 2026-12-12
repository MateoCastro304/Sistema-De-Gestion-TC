import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { InvalidCurrentPassword } from '../../domain/errors/invalid-current-password.error';
import { PasswordReused } from '../../domain/errors/password-reused.error';
import { Unauthenticated } from '../../domain/errors/unauthenticated.error';
import { PasswordHasher } from '../../domain/ports/password-hasher.port';
import { SessionRepository } from '../../domain/ports/session.repository';
import { UserAuthRepository } from '../../domain/ports/user-auth.repository';
import { NewPassword } from '../../domain/value-objects/new-password.vo';

export type ChangePasswordCommand = {
  userId: number;
  /** La sesión desde la que se hace el cambio: es la única que sigue abierta. */
  sessionId: string;
  currentPassword: string;
  newPassword: string;
};

/**
 * Cambio de contraseña propia (CU-54). Los chequeos van en el orden del contrato:
 * primero la política de la contraseña nueva, después que la actual sea la
 * vigente y por último que la nueva sea otra.
 *
 * Guarda el hash nuevo y cierra las demás sesiones del usuario con motivo
 * `PASSWORD_CHANGED` en una sola transacción (D-55): no puede quedar la
 * contraseña cambiada con sesiones viejas abiertas. Un pedido rechazado no
 * escribe nada y la contraseña actual incorrecta no cuenta como intento fallido
 * de ingreso, porque este caso de uso no toca `LoginThrottle`.
 */
@Injectable()
export class ChangePassword {
  constructor(
    private readonly users: UserAuthRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(command: ChangePasswordCommand): Promise<void> {
    const newPassword = NewPassword.create(command.newPassword);

    const user = await this.users.findById(command.userId);
    if (!user) throw new Unauthenticated();

    const currentHash = user.getPasswordHash();
    if (!(await this.hasher.verify(command.currentPassword, currentHash))) throw new InvalidCurrentPassword();
    if (await this.hasher.verify(newPassword.getValue(), currentHash)) throw new PasswordReused();

    const newHash = await this.hasher.hash(newPassword.getValue());
    const now = this.clock.now();

    await this.transactions.runInTransaction(async () => {
      await this.users.changePasswordHash(user.getId(), newHash);
      await this.sessions.endOthers({
        userId: user.getId(),
        exceptSessionId: command.sessionId,
        reason: 'PASSWORD_CHANGED',
        now,
      });
    });
  }
}
