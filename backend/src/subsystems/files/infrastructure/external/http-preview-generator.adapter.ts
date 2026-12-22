import { PreviewGenerationFailed } from '../../core/domain/errors/preview-generation-failed.error';
import { PreviewGeneratorUnavailable } from '../../core/domain/errors/preview-generator-unavailable.error';
import { FileStoragePort } from '../../core/domain/ports/file-storage.port';
import { PreviewGeneratorPort, PreviewRequest, PreviewResult } from '../../core/domain/ports/preview-generator.port';

export type ConverterSettings = {
  /** Dirección interna del conversor, sin `/convert`. */
  url: string;
  /** Cuánto espera el backend la respuesta: mayor que el tiempo máximo del conversor (ADR-017). */
  timeoutMs: number;
};

/** Lo que responde `POST /convert` cuando convirtió: el formato de la vista y qué derivados escribió. */
type ConvertResponse = { previewFormat: 'PDF' | 'GLB' | 'IMAGE'; thumbnail: boolean; printable: boolean };

/**
 * El conversor de vistas previas, un servicio HTTP interno (ADR-017). Es síncrono: el backend espera la respuesta.
 *
 * `POST {url}/convert` con
 * `{ fileId, extension, originalUrl, thumbnailUploadUrl, previewUploadUrl, printableUploadUrl }`: todas las URL son
 * firmadas con la dirección interna del almacenamiento (el conversor no tiene credenciales). Responde `200` con
 * `{ previewFormat, thumbnail, printable }`, que dicen qué escribió; `422` (formato sin conversión o archivo
 * dañado) es una falla definitiva, y `503`, `5xx`, tiempo agotado o sin conexión son fallas de infraestructura.
 */
export class HttpPreviewGeneratorAdapter extends PreviewGeneratorPort {
  /** Las URL firmadas valen lo que el conversor puede tardar y un margen. */
  private static readonly SIGNED_URL_SECONDS = 15 * 60;
  private static readonly PREVIEW_FORMATS = ['PDF', 'GLB', 'IMAGE'];
  private static readonly MAX_REASON_LENGTH = 500;

  constructor(
    private readonly storage: FileStoragePort,
    private readonly settings: ConverterSettings,
    private readonly fetchFn: typeof fetch,
  ) {
    super();
  }

  isConfigured(): boolean {
    return true;
  }

  async generate(request: PreviewRequest): Promise<PreviewResult> {
    const printableKey = request.previewKey.replace(/[^/]+$/, 'printable.pdf');
    const ttl = HttpPreviewGeneratorAdapter.SIGNED_URL_SECONDS;
    const [originalUrl, thumbnailUploadUrl, previewUploadUrl, printableUploadUrl] = await Promise.all([
      this.storage.signedInternalReadUrl(request.originalKey, ttl),
      this.storage.signedInternalWriteUrl(request.thumbnailKey, ttl),
      this.storage.signedInternalWriteUrl(request.previewKey, ttl),
      this.storage.signedInternalWriteUrl(printableKey, ttl),
    ]);

    const response = await this.call({
      fileId: request.fileId,
      extension: request.extension,
      originalUrl,
      thumbnailUploadUrl,
      previewUploadUrl,
      printableUploadUrl,
    });

    if (response.status === 422) {
      throw new PreviewGenerationFailed(await this.reasonOf(response));
    }
    if (!response.ok) {
      throw new PreviewGeneratorUnavailable(`El conversor respondió ${response.status}.`);
    }

    const body = await this.parse(response);
    return {
      previewFormat: body.previewFormat,
      thumbnailKey: body.thumbnail ? request.thumbnailKey : null,
      previewKey: request.previewKey,
      printableKey: body.printable ? printableKey : null,
    };
  }

  private async call(body: Record<string, string>): Promise<Response> {
    try {
      return await this.fetchFn(`${this.settings.url.replace(/\/+$/, '')}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.settings.timeoutMs),
      });
    } catch (error) {
      // Por el nombre y no por `instanceof`: la `DOMException` del tiempo agotado no siempre es un `Error` del realm.
      const name = typeof error === 'object' && error !== null ? String((error as { name?: unknown }).name) : '';
      const timedOut = name === 'TimeoutError' || name === 'AbortError';
      throw new PreviewGeneratorUnavailable(
        timedOut
          ? `El conversor no respondió en ${this.settings.timeoutMs} ms.`
          : `No se pudo llamar al conversor: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async parse(response: Response): Promise<ConvertResponse> {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new PreviewGeneratorUnavailable('El conversor respondió algo que no es JSON.');
    }
    const candidate = body as Partial<ConvertResponse> | null;
    if (
      !candidate ||
      !HttpPreviewGeneratorAdapter.PREVIEW_FORMATS.includes(String(candidate.previewFormat)) ||
      typeof candidate.thumbnail !== 'boolean' ||
      typeof candidate.printable !== 'boolean'
    ) {
      throw new PreviewGeneratorUnavailable('La respuesta del conversor no tiene la forma esperada.');
    }
    return candidate as ConvertResponse;
  }

  /** El motivo que informa el conversor (`message` o `detail`), recortado; si no, uno genérico. */
  private async reasonOf(response: Response): Promise<string> {
    const fallback = 'El conversor rechazó el archivo: formato sin conversión o contenido dañado.';
    try {
      const body = (await response.json()) as { message?: unknown; detail?: unknown } | null;
      const reason = [body?.message, body?.detail].find((value) => typeof value === 'string' && value.length > 0);
      return typeof reason === 'string' ? reason.slice(0, HttpPreviewGeneratorAdapter.MAX_REASON_LENGTH) : fallback;
    } catch {
      return fallback;
    }
  }
}
