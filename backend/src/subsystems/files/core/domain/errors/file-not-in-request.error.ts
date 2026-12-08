import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

/** El archivo pertenece a otra solicitud que la de la cotización. Se informa sobre `documentIds`. */
export class FileNotInRequest extends DomainValidationError {
  readonly code = 'VALIDATION_ERROR';
  readonly field = 'documentIds';

  constructor(readonly fileId: string) {
    super(`El archivo ${fileId} no pertenece a la solicitud de la cotización.`);
  }
}
