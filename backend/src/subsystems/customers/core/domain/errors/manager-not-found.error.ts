import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class ManagerNotFound extends DomainError {
  readonly code = 'MANAGER_NOT_FOUND';

  constructor(
    readonly factoryId: number,
    readonly managerId: number,
  ) {
    super(`El encargado ${managerId} no existe en la fábrica ${factoryId}`);
  }
}
