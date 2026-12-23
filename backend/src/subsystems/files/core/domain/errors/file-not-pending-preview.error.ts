import { BusinessRuleError } from '../../../../../shared/domain/errors/business-rule.error';

/**
 * Se quiso procesar la vista previa de un archivo que no está en la cola: sin confirmar o ya resuelta. Es un error
 * de programación del que procesa, no de un pedido HTTP.
 */
export class FileNotPendingPreview extends BusinessRuleError {
  readonly code = 'FILE_NOT_PENDING_PREVIEW';

  constructor(readonly fileId: string) {
    super(`El archivo ${fileId} no está esperando su vista previa.`);
  }
}
