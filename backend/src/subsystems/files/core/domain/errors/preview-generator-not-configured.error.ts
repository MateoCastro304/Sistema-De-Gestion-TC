import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * No hay conversor configurado (`FILE_CONVERTER_URL` vacía). El procesamiento ni lo llama (`isConfigured()`): este
 * error es la red de seguridad de quien lo llame igual. No sale por HTTP.
 */
export class PreviewGeneratorNotConfigured extends DomainError {
  readonly code = 'PREVIEW_GENERATOR_NOT_CONFIGURED';

  constructor() {
    super('El conversor de vistas previas no está configurado (FILE_CONVERTER_URL).');
  }
}
