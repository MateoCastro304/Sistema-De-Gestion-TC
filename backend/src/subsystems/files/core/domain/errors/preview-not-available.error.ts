import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

/** El archivo no tiene vista previa (`NO_PREVIEW`): solo se puede descargar el original. */
export class PreviewNotAvailable extends ConflictError {
  readonly code = 'PREVIEW_NOT_AVAILABLE';

  constructor() {
    super('El archivo no tiene vista previa: solo se puede descargar el original.');
  }
}
