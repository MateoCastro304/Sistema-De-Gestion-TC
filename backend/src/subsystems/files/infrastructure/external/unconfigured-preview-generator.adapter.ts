import { PreviewGeneratorNotConfigured } from '../../core/domain/errors/preview-generator-not-configured.error';
import { PreviewGeneratorPort, PreviewResult } from '../../core/domain/ports/preview-generator.port';

/**
 * Cuando `FILE_CONVERTER_URL` no está definida: la aplicación arranca igual y los archivos esperan en `PROCESSING`.
 * Cada intento se devuelve sin gastarse (ADR-017), así que al configurar el conversor se procesan todos.
 */
export class UnconfiguredPreviewGeneratorAdapter extends PreviewGeneratorPort {
  generate(): Promise<PreviewResult> {
    return Promise.reject(new PreviewGeneratorNotConfigured());
  }
}
