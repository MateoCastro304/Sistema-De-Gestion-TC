import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * No hay conversor configurado (`FILE_CONVERTER_URL` vacía): los archivos esperan en `PROCESSING` sin gastar
 * intentos hasta que exista. No sale por HTTP.
 */
export class PreviewGeneratorNotConfigured extends DomainError {
  readonly code = 'PREVIEW_GENERATOR_NOT_CONFIGURED';

  constructor() {
    super('El conversor de vistas previas no está configurado (FILE_CONVERTER_URL).');
  }
}
