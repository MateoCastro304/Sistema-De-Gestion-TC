import { Logger } from '@nestjs/common';
import { ReportGenerationFailed } from '../../core/domain/errors/report-generation-failed.error';
import { QuotationReportRenderer } from '../../core/domain/ports/quotation-report-renderer.port';
import type { QuotationReport } from '../../core/domain/value-objects/quotation-report.vo';

export type ReportConverterSettings = {
  /** Dirección interna del conversor, sin la ruta. Sin ella no se puede generar el informe. */
  url?: string;
  timeoutMs: number;
};

/**
 * El informe lo arma el conversor (`POST {url}/generate-quotation-report`): recibe lo que dice el informe y la URL
 * firmada donde dejar el PDF, y responde `{ sizeBytes }`. Las fechas viajan tal como las guarda la cotización
 * (`AAAA-MM-DD`, ya en la zona del negocio). Cualquier falla es `ReportGenerationFailed`: el motivo queda en el log.
 */
export class HttpQuotationReportRendererAdapter extends QuotationReportRenderer {
  private readonly logger = new Logger(HttpQuotationReportRendererAdapter.name);

  constructor(
    private readonly settings: ReportConverterSettings,
    private readonly fetchFn: typeof fetch,
  ) {
    super();
  }

  async render(report: QuotationReport, uploadUrl: string): Promise<{ sizeBytes: number }> {
    if (!this.settings.url) {
      return this.fail('El conversor no está configurado (FILE_CONVERTER_URL).');
    }
    let status: number;
    let body: { sizeBytes?: unknown } | null = null;
    try {
      const response = await this.fetchFn(`${this.settings.url.replace(/\/+$/, '')}/generate-quotation-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report, uploadUrl }),
        signal: AbortSignal.timeout(this.settings.timeoutMs),
      });
      status = response.status;
      if (response.ok) body = (await response.json()) as { sizeBytes?: unknown } | null;
    } catch (error) {
      // Solo el nombre: el mensaje podría arrastrar la URL firmada.
      return this.fail(`No se pudo llamar al conversor (${(error as { name?: string }).name ?? 'error'}).`);
    }
    const sizeBytes = body?.sizeBytes;
    if (typeof sizeBytes !== 'number' || sizeBytes <= 0) {
      return this.fail(`El conversor respondió ${status} sin el tamaño del PDF.`);
    }
    return { sizeBytes };
  }

  private fail(reason: string): never {
    this.logger.error(reason);
    throw new ReportGenerationFailed();
  }
}
