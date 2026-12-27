import type { ReportComponents, ReportDiscounts } from '../value-objects/report-options.vo';

/** Un informe generado: su archivo y con qué opciones salió. */
export type NewQuoteDocument = {
  quotationId: number;
  fileId: string;
  components: ReportComponents;
  discounts: ReportDiscounts;
  generatedByUserId: number;
  generatedAt: Date;
};

/** El registro de los informes de cada cotización. */
export abstract class QuoteDocumentRepository {
  abstract add(document: NewQuoteDocument): Promise<void>;
}
