import { DomainError } from '../../../../../shared/domain/errors/domain.error';

export class PartNotFound extends DomainError {
  readonly code = 'PART_NOT_FOUND';

  constructor(readonly partId: number) {
    super(`La pieza ${partId} no existe`);
  }
}
