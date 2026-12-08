import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El archivo no existe o su subida todavía no se confirmó. */
export class FileNotFound extends DomainError {
  readonly code = 'FILE_NOT_FOUND';

  constructor(readonly fileId: string) {
    super(`El archivo ${fileId} no existe`);
  }
}
