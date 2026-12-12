import { BusinessRuleError } from '../../../../../shared/domain/errors/business-rule.error';

export class RequesterInactive extends BusinessRuleError {
  readonly code = 'REQUESTER_INACTIVE';

  constructor() {
    super('El encargado cliente está dado de baja o pertenece a una fábrica dada de baja.');
  }
}
