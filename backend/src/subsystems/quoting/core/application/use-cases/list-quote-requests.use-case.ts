import { Injectable } from '@nestjs/common';
import type { QuoteRequest } from '../../domain/entities/quote-request.entity';
import { ListQuoteRequestsQuery, QuoteRequestRepository } from '../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../domain/ports/request-documents.port';
import { RequesterDirectory } from '../../domain/ports/requester-directory.port';
import type { DocumentType } from '../../domain/value-objects/document-type';
import { QuoteRequestAssembler, QuoteRequestParties } from '../quote-request-assembler';

/** Lo que pide el que lista: las coincidencias de encargado las resuelve el caso de uso. */
export type ListQuoteRequestsInput = Omit<ListQuoteRequestsQuery, 'matchingRequesters'>;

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
    private readonly requesters: RequesterDirectory,
  ) {}

  async execute(query: ListQuoteRequestsInput): Promise<QuoteRequestSummaryPage> {
    // El nombre del encargado y el de la fábrica son del cliente: se resuelven antes de filtrar.
    const matchingRequesters = query.search?.trim() ? await this.requesters.findMatching(query.search) : [];
    const { items, total } = await this.requests.list({ ...query, matchingRequesters });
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
