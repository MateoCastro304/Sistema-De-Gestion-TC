import { PreviewGeneratorNotConfigured } from '../../core/domain/errors/preview-generator-not-configured.error';
import { PreviewGeneratorPort, PreviewResult } from '../../core/domain/ports/preview-generator.port';

/**
 * Cuando `FILE_CONVERTER_URL` no está definida: la aplicación arranca igual y los archivos esperan en `PROCESSING`.
 * El procesamiento ni los toma (`isConfigured()` es `false`), así que no escribe la base: al configurar el conversor
 * se procesan todos, sin intentos gastados (ADR-017).
 */
export class UnconfiguredPreviewGeneratorAdapter extends PreviewGeneratorPort {
  isConfigured(): boolean {
    return false;
  }

  generate(): Promise<PreviewResult> {
    return Promise.reject(new PreviewGeneratorNotConfigured());
  }
}
