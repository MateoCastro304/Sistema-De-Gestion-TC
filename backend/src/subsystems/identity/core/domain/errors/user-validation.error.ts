import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * `field` identifica qué campo del body la violó (username, password,
 * roles o reason) — lo necesita el filtro HTTP para armar el `details: [{field,
 * message}]` que pide el contrato, sin tener que adivinar a partir del
 * texto del mensaje.
 */
export class UserValidationError extends DomainError {
  constructor(
    message: string,
    public readonly field: 'username' | 'password' | 'roles' | 'reason',
  ) {
    super(message);
  }
}
