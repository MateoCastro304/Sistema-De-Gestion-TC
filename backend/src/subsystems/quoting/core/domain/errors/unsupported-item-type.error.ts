import { DomainError } from '../../../../../shared/domain/errors/domain.error';
import type { ItemType } from '../value-objects/item-components.vo';

/**
 * El plan de un ítem que no es una pieza individual todavía no se puede leer: la estructura de los componentes
 * llega con CU-14.2. No es un error del catálogo del contrato: hoy la API no permite registrar esos ítems.
 */
export class UnsupportedItemType extends DomainError {
  constructor(
    readonly itemId: number,
    readonly itemType: ItemType,
  ) {
    super(`El plan del ítem ${itemId} (${itemType}) todavía no se puede consultar`);
  }
}
