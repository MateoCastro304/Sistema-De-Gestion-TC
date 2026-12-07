import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La operación no se admite porque la fábrica está dada de baja. */
export class FactoryInactive extends DomainError {
  readonly code = 'FACTORY_INACTIVE';

  constructor(readonly factoryId: number | null) {
    super('La fábrica está dada de baja');
  }
}
