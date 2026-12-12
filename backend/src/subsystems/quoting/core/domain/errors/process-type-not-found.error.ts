import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El registro del catálogo que se quiso usar en el ítem no existe. */
export class ProcessTypeNotFound extends DomainError {
  readonly code = 'PROCESS_TYPE_NOT_FOUND';

  constructor(readonly processTypeId: number) {
    super(`El tipo de proceso ${processTypeId} no existe`);
  }
}
