import { BusinessRuleError } from '../../../../../shared/domain/errors/business-rule.error';

export class AssigneeNotAvailable extends BusinessRuleError {
  readonly code = 'ASSIGNEE_NOT_AVAILABLE';

  constructor() {
    super('El usuario elegido no es un Encargado de Cotización activo. Elegí otro.');
  }
}
