import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** CU-08: el usuario ya estaba dado de baja. Mapeado a 409 USER_INACTIVE. */
export class UserAlreadyInactive extends DomainError {
  constructor(public readonly id: number) {
    super('El usuario ya está dado de baja.');
  }
}
