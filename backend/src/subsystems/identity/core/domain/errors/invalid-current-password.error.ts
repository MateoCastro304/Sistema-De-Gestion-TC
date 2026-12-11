import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * La contraseña actual enviada no coincide con la vigente. Es un 400 y no un
 * 401: la sesión es válida, lo que falló fue un dato del formulario.
 */
export class InvalidCurrentPassword extends DomainError {
  readonly code = 'INVALID_CURRENT_PASSWORD';
  readonly field = 'currentPassword';

  constructor() {
    super('La contraseña actual es incorrecta');
  }
}
