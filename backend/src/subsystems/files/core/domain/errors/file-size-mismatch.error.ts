import { BusinessRuleError } from '../../../../../shared/domain/errors/business-rule.error';

export class FileSizeMismatch extends BusinessRuleError {
  readonly code = 'FILE_SIZE_MISMATCH';

  constructor() {
    super('El archivo subido no tiene el tamaño declarado. Se descartó: volvé a cargarlo.');
  }
}
