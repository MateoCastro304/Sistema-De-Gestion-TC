import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El código de la fábrica ya lo usa otra (activa o dada de baja), o no es el de la fábrica que se reactiva. */
export class FactoryCodeTaken extends DomainError {
  readonly code = 'FACTORY_CODE_TAKEN';
  readonly field = 'code';

  constructor(message: string = 'El código ya está en uso') {
    super(message);
  }
}
