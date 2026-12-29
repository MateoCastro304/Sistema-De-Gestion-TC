import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../../shared/transaction/transaction-manager.port';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationReportRenderer } from '../../../domain/ports/quotation-report-renderer.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';
import { QuoteDocumentRepository } from '../../../domain/ports/quote-document.repository';
import { ReportFiles, ReportUploadSlot } from '../../../domain/ports/report-files.port';
import { QuotationReport } from '../../../domain/value-objects/quotation-report.vo';
import { ReportComponents, ReportDiscounts, ReportOptions } from '../../../domain/value-objects/report-options.vo';
import { GetQuotationDetail } from './get-quotation-detail.use-case';

/** La URL del informe vence en una hora, como la vista de un archivo (D-84). */
const REPORT_URL_TTL_SECONDS = 3600;

export type GenerateQuotationReportInput = {
  quotationId: number;
  userId: number;
  components?: ReportComponents;
  discounts?: ReportDiscounts;
};

export type GeneratedReport = {
  fileName: string;
  url: string;
  expiresAt: Date;
};

/** Genera el informe al cliente de una cotización emitida (CU-20). La cotización no cambia. */
@Injectable()
export class GenerateQuotationReport {
  private readonly logger = new Logger(GenerateQuotationReport.name);

  constructor(
    private readonly quotations: QuotationRepository,
    private readonly detail: GetQuotationDetail,
    private readonly renderer: QuotationReportRenderer,
    private readonly files: ReportFiles,
    private readonly documents: QuoteDocumentRepository,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: GenerateQuotationReportInput): Promise<GeneratedReport> {
    const options = ReportOptions.create(input);
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    quotation.assertIssued();

    const report = QuotationReport.create(await this.detail.execute(input.quotationId), options);
    const fileName = `Cotización ${report.number} - Tornería Castro.pdf`;
    const slot = await this.files.reserve(input.quotationId);
    await this.store(slot, report, options, fileName, input);

    const expiresAt = new Date(this.clock.now().getTime() + REPORT_URL_TTL_SECONDS * 1000);
    const url = await this.files.readUrl(slot.storageKey, REPORT_URL_TTL_SECONDS);
    return { fileName, url, expiresAt };
  }

  /** Genera y registra el PDF. Si algo falla, lo que haya quedado subido se borra. */
  private async store(
    slot: ReportUploadSlot,
    report: QuotationReport,
    options: ReportOptions,
    fileName: string,
    input: GenerateQuotationReportInput,
  ): Promise<void> {
    try {
      // Fuera de la transacción: el generador es un servicio externo.
      const { sizeBytes } = await this.renderer.render(report, slot.uploadUrl);
      await this.transactions.runInTransaction(async () => {
        const fileId = await this.files.register({
          quotationId: input.quotationId,
          storageKey: slot.storageKey,
          fileName,
          sizeBytes,
          uploadedByUserId: input.userId,
        });
        await this.documents.add({
          quotationId: input.quotationId,
          fileId,
          components: options.components,
          discounts: options.discounts,
          generatedByUserId: input.userId,
          generatedAt: this.clock.now(),
        });
      });
    } catch (error) {
      await this.discard(slot.storageKey);
      throw error;
    }
  }

  /** Si no se puede borrar, solo queda ocupando espacio: el error que se informa es el que lo provocó. */
  private async discard(storageKey: string): Promise<void> {
    try {
      await this.files.discard(storageKey);
    } catch (error) {
      this.logger.error(`Quedó un informe sin registro, ${storageKey}: ${String(error)}`);
    }
  }
}
