import type { PreviewOutcome } from '../../../core/domain/entities/stored-file.entity';
import { PreviewGeneratorPort, PreviewRequest, PreviewResult } from '../../../core/domain/ports/preview-generator.port';

/** Qué hace una llamada: devolver este resultado (completo o con partes distintas del éxito normal) o lanzar este error. */
export type PreviewReply = Partial<PreviewOutcome> | Error;

/**
 * Conversor en memoria para los tests unitarios. Sin programar nada convierte con éxito: devuelve las claves pedidas
 * y el formato que corresponde a la extensión. `program` cambia lo que responde para un archivo, en orden y
 * repitiendo la última respuesta.
 */
export class InMemoryPreviewGenerator extends PreviewGeneratorPort {
  readonly calls: PreviewRequest[] = [];
  private readonly programmed = new Map<string, PreviewReply[]>();
  /** Lo que ocurre dentro de la conversión, para probar qué pasa mientras está en curso. */
  duringGenerate: (() => Promise<void>) | null = null;
  /** Para simular que no hay conversor configurado. */
  configured = true;

  isConfigured(): boolean {
    return this.configured;
  }

  program(fileId: string, ...replies: PreviewReply[]): void {
    this.programmed.set(fileId, [...replies]);
  }

  async generate(request: PreviewRequest): Promise<PreviewResult> {
    this.calls.push(request);
    await this.duringGenerate?.();
    const queue = this.programmed.get(request.fileId);
    const reply = queue && (queue.length > 1 ? queue.shift() : queue[0]);
    if (reply instanceof Error) {
      throw reply;
    }
    return { ...this.success(request), ...reply };
  }

  private success(request: PreviewRequest): PreviewResult {
    const extension = request.extension.toLowerCase();
    let previewFormat: PreviewResult['previewFormat'] = 'GLB';
    if (['pdf', 'dwg', 'dxf'].includes(extension)) previewFormat = 'PDF';
    if (['jpg', 'jpeg', 'png'].includes(extension)) previewFormat = 'IMAGE';
    return {
      previewFormat,
      thumbnailKey: request.thumbnailKey,
      previewKey: request.previewKey,
      printableKey: null,
    };
  }
}
