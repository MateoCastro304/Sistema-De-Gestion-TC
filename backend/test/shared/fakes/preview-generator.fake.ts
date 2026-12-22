import { PreviewGeneratorPort } from '../../../src/subsystems/files/core/domain/ports/preview-generator.port';

/** Lo que el caso de uso le pide al conversor (misma forma que `PreviewRequest` del puerto). */
export type FakePreviewRequest = {
  fileId: string;
  extension: string;
  originalKey: string;
  thumbnailKey: string;
  previewKey: string;
};

/** Lo que devuelve el conversor (misma forma que `PreviewResult` del puerto). */
export type FakePreviewResult = {
  previewFormat: 'PDF' | 'GLB' | 'IMAGE';
  thumbnailKey: string | null;
  previewKey: string;
  printableKey: string | null;
};

/** Qué hace una llamada: devolver este resultado (completo o con partes distintas del éxito normal) o lanzar este error. */
export type FakePreviewOutcome = Partial<FakePreviewResult> | Error;

const PDF_EXTENSIONS = ['pdf', 'dwg', 'dxf'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];

/**
 * Conversor en memoria: ninguna prueba llama al servicio de conversión.
 *
 * Sin programar nada, convierte con éxito: devuelve las claves que se le pidieron, el formato que
 * corresponde a la extensión y ningún imprimible. `program` cambia lo que responde para un archivo;
 * `hold` detiene las conversiones hasta que la prueba las suelta.
 */
export class FakePreviewGenerator implements PreviewGeneratorPort {
  /** Todas las llamadas, en orden. */
  readonly calls: FakePreviewRequest[] = [];
  /** La mayor cantidad de conversiones que estuvieron en curso a la vez. */
  peakInFlight = 0;

  private inFlight = 0;
  private gate: Promise<void> | null = null;
  private readonly programmed = new Map<string, FakePreviewOutcome[]>();

  reset(): void {
    this.calls.length = 0;
    this.peakInFlight = 0;
    this.inFlight = 0;
    this.gate = null;
    this.programmed.clear();
  }

  /**
   * Programa las respuestas de un archivo, una por llamada y en orden; la última se repite.
   * Para una falla se pasa el error que lanza el conversor (por ejemplo, `new PreviewGenerationFailed(...)`).
   */
  program(fileId: string, ...outcomes: FakePreviewOutcome[]): void {
    this.programmed.set(fileId, [...outcomes]);
  }

  /** Llamadas hechas para un archivo. */
  callsOf(fileId: string): FakePreviewRequest[] {
    return this.calls.filter((call) => call.fileId === fileId);
  }

  /** Detiene toda conversión que empiece desde ahora. Devuelve la función que las suelta. */
  hold(): () => void {
    let release!: () => void;
    this.gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    return () => {
      this.gate = null;
      release();
    };
  }

  /** El conversor de las pruebas siempre está configurado. */
  isConfigured(): boolean {
    return true;
  }

  async generate(request: FakePreviewRequest): Promise<FakePreviewResult> {
    this.calls.push(request);
    this.inFlight += 1;
    this.peakInFlight = Math.max(this.peakInFlight, this.inFlight);
    try {
      if (this.gate) await this.gate;
      return this.resolve(request);
    } finally {
      this.inFlight -= 1;
    }
  }

  private resolve(request: FakePreviewRequest): FakePreviewResult {
    const queue = this.programmed.get(request.fileId);
    const outcome = queue && (queue.length > 1 ? queue.shift() : queue[0]);
    if (outcome instanceof Error) throw outcome;
    return { ...this.success(request), ...outcome };
  }

  private success(request: FakePreviewRequest): FakePreviewResult {
    const extension = request.extension.toLowerCase();
    let previewFormat: FakePreviewResult['previewFormat'] = 'GLB';
    if (PDF_EXTENSIONS.includes(extension)) previewFormat = 'PDF';
    if (IMAGE_EXTENSIONS.includes(extension)) previewFormat = 'IMAGE';
    return {
      previewFormat,
      thumbnailKey: request.thumbnailKey,
      previewKey: request.previewKey,
      printableKey: null,
    };
  }
}
