import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class FactoryNotFound extends DomainError {
  readonly code = 'FACTORY_NOT_FOUND';

  constructor(readonly factoryId: number) {
    super(`La fábrica ${factoryId} no existe`);
  }
}
