import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * El conversor no pudo atender: error `5xx`, tiempo agotado, ocupado (`503`) o sin red (ADR-017). Es una falla de
 * infraestructura: se reintenta con espera. No sale por HTTP: la guarda el procesamiento.
 */
export class PreviewGeneratorUnavailable extends DomainError {
  readonly code = 'PREVIEW_GENERATOR_UNAVAILABLE';

  constructor(reason: string) {
    super(reason);
  }
}
