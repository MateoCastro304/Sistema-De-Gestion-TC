import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** La fábrica ya tiene una pieza con ese plano, revisión y variante. */
export class PartAlreadyExists extends DomainError {
  readonly code = 'PART_ALREADY_EXISTS';
  readonly field = 'part.drawingNumber';

  constructor() {
    super('Esa pieza ya existe en la fábrica: confirmá que el ítem corresponde a ella o registrá una variante nueva.');
  }
}
