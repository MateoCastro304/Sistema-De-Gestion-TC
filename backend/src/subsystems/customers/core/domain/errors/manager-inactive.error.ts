import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El encargado ya estaba dado de baja. */
export class ManagerInactive extends DomainError {
  readonly code = 'MANAGER_INACTIVE';

  constructor() {
    super('El encargado ya está dado de baja');
  }
}
