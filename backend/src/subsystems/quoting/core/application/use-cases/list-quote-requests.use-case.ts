import { Injectable } from '@nestjs/common';
import type { QuoteRequest } from '../../domain/entities/quote-request.entity';
import { ListQuoteRequestsQuery, QuoteRequestRepository } from '../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../domain/ports/request-documents.port';
import type { DocumentType } from '../../domain/value-objects/document-type';
import { QuoteRequestAssembler, QuoteRequestParties } from '../quote-request-assembler';

export type QuoteRequestSummary = QuoteRequestParties & {
  request: QuoteRequest;
  /** Cantidad de documentos confirmados por grupo. */
  documentCounts: Record<DocumentType, number>;
};

export type QuoteRequestSummaryPage = {
  items: QuoteRequestSummary[];
  total: number;
  page: number;
  limit: number;
};

@Injectable()
export class ListQuoteRequests {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly assembler: QuoteRequestAssembler,
    private readonly documents: RequestDocuments,
  ) {}

  async execute(query: ListQuoteRequestsQuery): Promise<QuoteRequestSummaryPage> {
    const { items, total } = await this.requests.list(query);
    const documents = await this.documents.listConfirmed(items.map((request) => request.getId()!));

    const summaries = await Promise.all(
      items.map(async (request) => ({
        request,
        ...(await this.assembler.partiesOf(request)),
        documentCounts: this.countByType(documents, request.getId()!),
      })),
    );
    return { items: summaries, total, page: query.page, limit: query.limit };
  }

  private countByType(documents: RequestDocument[], requestId: number): Record<DocumentType, number> {
    const counts: Record<DocumentType, number> = { REQUEST_PDF: 0, DRAWING: 0, PATTERN_PHOTO: 0, MODEL_3D: 0 };
    for (const document of documents) {
      if (document.requestId === requestId) counts[document.type] += 1;
    }
    return counts;
  }
}
