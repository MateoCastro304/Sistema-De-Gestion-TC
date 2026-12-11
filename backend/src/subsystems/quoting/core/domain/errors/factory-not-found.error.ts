import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

export class FactoryNotFound extends NotFoundError {
  readonly code = 'FACTORY_NOT_FOUND';

  constructor() {
    super('No existe una fábrica con ese identificador.');
  }
}
