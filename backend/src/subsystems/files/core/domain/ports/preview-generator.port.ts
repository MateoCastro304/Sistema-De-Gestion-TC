import type { PreviewOutcome } from '../entities/stored-file.entity';

/** Lo que se le pide al conversor para un archivo: de dónde leer y dónde escribir los derivados. */
export type PreviewRequest = {
  fileId: string;
  extension: string;
  originalKey: string;
  thumbnailKey: string;
  previewKey: string;
};

/** Lo que devuelve: los derivados ya escritos y el formato de la vista. */
export type PreviewResult = PreviewOutcome;

/**
 * El conversor que prepara la miniatura, la vista web y, si corresponde, el PDF imprimible de un archivo (ADR-017).
 * Lee el original y escribe los derivados directo en el almacenamiento: el contenido no pasa por el backend.
 *
 * - `PreviewGenerationFailed`: falla definitiva (formato sin conversión, archivo dañado).
 * - `PreviewGeneratorUnavailable`: falla de infraestructura (caído, ocupado, tiempo agotado).
 */
export abstract class PreviewGeneratorPort {
  /**
   * Hay un conversor al que llamar. Sin él, el procesamiento no toma archivos ni escribe la base: esperan en
   * `PROCESSING` hasta que se configure (ADR-017).
   */
  abstract isConfigured(): boolean;

  abstract generate(request: PreviewRequest): Promise<PreviewResult>;
}
