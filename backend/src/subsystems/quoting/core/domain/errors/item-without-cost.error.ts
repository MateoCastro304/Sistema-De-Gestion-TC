import { BusinessRuleError } from '../../../../../shared/domain/errors/business-rule.error';

/** El costo total del ítem, o el de un componente, da 0,00 (RN12). */
export class ItemWithoutCost extends BusinessRuleError {
  readonly code = 'ITEM_WITHOUT_COST';

  constructor() {
    super('El ítem y cada uno de sus componentes tienen que tener al menos un costo.');
  }
}
