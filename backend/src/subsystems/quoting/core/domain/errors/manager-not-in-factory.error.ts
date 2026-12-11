import { ValidationError } from '../../../../../shared/domain/errors/validation.error';

/** El encargado cliente indicado no existe en esa fábrica. */
export class ManagerNotInFactory extends ValidationError {
  readonly code = 'VALIDATION_ERROR';

  constructor() {
    super('Los datos enviados no son válidos.', [
      { field: 'managerId', message: 'No existe un encargado con ese identificador en la fábrica.' },
    ]);
  }
}
