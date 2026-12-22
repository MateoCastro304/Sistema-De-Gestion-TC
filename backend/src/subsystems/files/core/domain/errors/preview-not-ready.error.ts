import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** La vista previa se pidió mientras el archivo se procesa (`PROCESSING`). */
export class PreviewNotReady extends ConflictError {
  readonly code = 'PREVIEW_NOT_READY';

  constructor() {
    super('La vista previa del archivo todavía no está lista.');
  }
}
