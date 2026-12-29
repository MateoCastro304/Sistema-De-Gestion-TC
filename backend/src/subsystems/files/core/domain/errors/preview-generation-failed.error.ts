import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * El conversor rechazó el archivo: el formato no tiene conversión o el contenido está dañado (ADR-017, `422`).
 * Es una falla definitiva: reintentar no cambia el resultado. No sale por HTTP: la guarda el procesamiento.
 */
export class PreviewGenerationFailed extends DomainError {
  readonly code = 'PREVIEW_GENERATION_FAILED';

  constructor(reason: string) {
    super(reason);
  }
}
