import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El registro del catálogo que se quiso usar en el ítem no existe. */
export class MaterialNotFound extends DomainError {
  readonly code = 'MATERIAL_NOT_FOUND';

  constructor(readonly materialId: number) {
    super(`El material ${materialId} no existe`);
  }
}
