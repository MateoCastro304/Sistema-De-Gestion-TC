import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El plano ya existe en la fábrica con otra revisión: hay que indicar que es una revisión nueva. */
export class PartDrawingExists extends DomainError {
  readonly code = 'PART_DRAWING_EXISTS';
  readonly field = 'part.mode';

  constructor() {
    super('Ese plano ya existe con otra revisión: indicá si es una revisión nueva.');
  }
}
