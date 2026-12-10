import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';

export class FileNotUploaded extends ConflictError {
  readonly code = 'FILE_NOT_UPLOADED';

  constructor() {
    super('El archivo todavía no se subió: la subida no terminó o falló.');
  }
}
