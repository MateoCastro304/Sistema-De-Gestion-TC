import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class MaterialNotFound extends DomainError {
  readonly code = 'MATERIAL_NOT_FOUND';

  constructor() {
    super('No se encontró el material solicitado.');
  }
}
