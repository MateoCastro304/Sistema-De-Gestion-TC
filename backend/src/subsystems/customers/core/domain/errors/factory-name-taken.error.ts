import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class FactoryNameTaken extends DomainError {
  readonly code = 'FACTORY_NAME_TAKEN';
  readonly field = 'legalName';

  constructor() {
    super('Ya existe una fábrica activa con ese nombre');
  }
}
