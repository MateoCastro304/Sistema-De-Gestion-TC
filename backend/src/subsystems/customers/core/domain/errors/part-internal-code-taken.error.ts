import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * Otro pedido tomó a la vez el mismo código interno de la fábrica. No llega al cliente: `RegisterPart` vuelve a
 * calcular el correlativo y reintenta.
 */
export class PartInternalCodeTaken extends DomainError {
  readonly code = 'PART_INTERNAL_CODE_TAKEN';

  constructor() {
    super('El código interno de la pieza ya fue tomado por otro pedido.');
  }
}
