import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class FactoryCuitTaken extends DomainError {
  readonly code = 'FACTORY_CUIT_TAKEN';
  readonly field = 'cuit';

  /** @param cuit los 11 dígitos, sin guiones. */
  constructor(cuit: string) {
    super(`Ya existe una fábrica registrada con ese CUIT ${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}.`);
  }
}
