import { ReportGenerationFailed } from '../../../core/domain/errors/report-generation-failed.error';
import { QuotationReportRenderer } from '../../../core/domain/ports/quotation-report-renderer.port';
import { NewQuoteDocument, QuoteDocumentRepository } from '../../../core/domain/ports/quote-document.repository';
import { NewReportFile, ReportFiles, ReportUploadSlot } from '../../../core/domain/ports/report-files.port';
import { QuotationReport } from '../../../core/domain/value-objects/quotation-report.vo';

export class FakeQuotationReportRenderer extends QuotationReportRenderer {
  readonly rendered: { report: QuotationReport; uploadUrl: string }[] = [];
  fails = false;

  async render(report: QuotationReport, uploadUrl: string): Promise<{ sizeBytes: number }> {
    if (this.fails) throw new ReportGenerationFailed();
    this.rendered.push({ report, uploadUrl });
    return { sizeBytes: 2048 };
  }
}

export class FakeReportFiles extends ReportFiles {
  readonly registered: NewReportFile[] = [];
  readonly discarded: string[] = [];
  private reserved = 0;

  async reserve(quotationId: number): Promise<ReportUploadSlot> {
    const storageKey = `reports/${quotationId}/${++this.reserved}.pdf`;
    return { storageKey, uploadUrl: `http://storage/upload/${storageKey}` };
  }

  async register(file: NewReportFile): Promise<string> {
    this.registered.push(file);
    return `file-${this.registered.length}`;
  }

  async readUrl(storageKey: string, ttlSeconds: number): Promise<string> {
    return `http://storage/read/${storageKey}?ttl=${ttlSeconds}`;
  }

  async discard(storageKey: string): Promise<void> {
    this.discarded.push(storageKey);
  }
}

export class InMemoryQuoteDocumentRepository extends QuoteDocumentRepository {
  readonly documents: NewQuoteDocument[] = [];
  fails = false;

  async add(document: NewQuoteDocument): Promise<void> {
    if (this.fails) throw new Error('No se pudo escribir');
    this.documents.push(document);
  }
}
