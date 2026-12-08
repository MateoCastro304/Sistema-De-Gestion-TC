import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El archivo ya está asociado a otra pieza (D-94: un archivo se asocia como máximo a una pieza). */
export class FileBelongsToOtherPart extends DomainError {
  readonly code = 'FILE_BELONGS_TO_OTHER_PART';
  readonly field = 'documentIds';

  constructor(readonly fileId: string) {
    super(`El archivo ${fileId} ya está asociado a otra pieza.`);
  }
}
