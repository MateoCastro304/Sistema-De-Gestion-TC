import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La contraseña nueva es igual a la vigente. */
export class PasswordReused extends DomainError {
  readonly code = 'PASSWORD_REUSED';
  readonly field = 'newPassword';

  constructor() {
    super('La nueva contraseña tiene que ser distinta de la actual. Elegí otra.');
  }
}
