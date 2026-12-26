import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import type { QuoteRequest } from '../../../domain/entities/quote-request.entity';
import { ExpiredOffersPolicy } from '../../../domain/expired-offers-policy';
import { ListQuoteRequestsQuery, QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../../domain/ports/request-documents.port';
import { RequestOffer, RequestOffersReader } from '../../../domain/ports/request-offers-reader.port';
import { RequesterDirectory } from '../../../domain/ports/requester-directory.port';
import type { DocumentType } from '../../../domain/value-objects/document-type';
import { QuoteRequestAssembler, QuoteRequestParties } from '../../quote-request-assembler';

/** Lo que pide el que lista: las coincidencias de encargado las resuelve el caso de uso. */
export type ListQuoteRequestsInput = Omit<ListQuoteRequestsQuery, 'matchingRequesters'>;

export type QuoteRequestSummary = QuoteRequestParties & {
  request: QuoteRequest;
  /** Cantidad de documentos confirmados por grupo. */
  documentCounts: Record<DocumentType, number>;
  expiredOffersWarning: boolean;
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
    private readonly offers: RequestOffersReader,
    private readonly clock: ClockPort,
  ) {}

  async execute(query: ListQuoteRequestsInput): Promise<QuoteRequestSummaryPage> {
    // El nombre del encargado y el de la fábrica son del cliente: se resuelven antes de filtrar.
    const matchingRequesters = query.search?.trim() ? await this.requesters.findMatching(query.search) : [];
    const { items, total } = await this.requests.list({ ...query, matchingRequesters });
    const requestIds = items.map((request) => request.getId());
    const [documents, offers] = await Promise.all([
      this.documents.listConfirmed(requestIds),
      this.offers.ofRequests(requestIds),
    ]);
    const today = this.clock.today();

    const summaries = await Promise.all(
      items.map(async (request) => ({
        request,
        ...(await this.assembler.partiesOf(request)),
        documentCounts: this.countByType(documents, request.getId()),
        expiredOffersWarning: ExpiredOffersPolicy.applies(
          request.getStatus(),
          this.offersOf(offers, request.getId()),
          today,
        ),
      })),
    );
    return { items: summaries, total, page: query.page, limit: query.limit };
  }

  private offersOf(offers: RequestOffer[], requestId: number): RequestOffer[] {
    return offers.filter((offer) => offer.requestId === requestId);
  }

  private countByType(documents: RequestDocument[], requestId: number): Record<DocumentType, number> {
    const counts: Record<DocumentType, number> = { REQUEST_PDF: 0, DRAWING: 0, PATTERN_PHOTO: 0, MODEL_3D: 0 };
    for (const document of documents) {
      if (document.requestId === requestId) counts[document.type] += 1;
    }
    return counts;
  }
}
