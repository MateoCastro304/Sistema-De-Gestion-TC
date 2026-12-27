import type { QuotationReport } from '../value-objects/quotation-report.vo';

/** El generador del PDF del informe (RN42). */
export abstract class QuotationReportRenderer {
  /**
   * Genera el PDF y lo sube a `uploadUrl`. Devuelve su tamaño.
   * Lanza `ReportGenerationFailed` si no se puede generar.
   */
  abstract render(report: QuotationReport, uploadUrl: string): Promise<{ sizeBytes: number }>;
}
