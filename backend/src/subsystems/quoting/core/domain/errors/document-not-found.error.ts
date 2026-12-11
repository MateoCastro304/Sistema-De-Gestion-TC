import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Un archivo de `documentIds` no existe. */
export class DocumentNotFound extends DomainError {
  readonly code = 'FILE_NOT_FOUND';

  constructor(readonly documentId: string) {
    super(`El archivo ${documentId} no existe`);
  }
}
