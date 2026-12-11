import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * La contraseña nueva no cumple la política de `POST /auth/change-password`
 * (RNF08). `field` lo necesita el filtro HTTP para armar el
 * `details: [{ field, message }]` del contrato.
 */
export class PasswordPolicyViolation extends DomainError {
  readonly code = 'VALIDATION_ERROR';
  readonly field = 'newPassword';
}
