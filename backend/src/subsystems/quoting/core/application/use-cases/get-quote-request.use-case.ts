import { Injectable } from '@nestjs/common';
import type { QuoteRequest } from '../../domain/entities/quote-request.entity';
import { QuoteRequestNotFound } from '../../domain/errors/quote-request-not-found.error';
import { QuoteRequestRepository } from '../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../domain/ports/request-documents.port';
import { QuoteRequestAssembler, QuoteRequestParties } from '../quote-request-assembler';

export type QuoteRequestDetail = QuoteRequestParties & {
  request: QuoteRequest;
  documents: RequestDocument[];
};

@Injectable()
export class GetQuoteRequest {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly assembler: QuoteRequestAssembler,
    private readonly documents: RequestDocuments,
  ) {}

  async execute(requestId: number): Promise<QuoteRequestDetail> {
    const request = await this.requests.findById(requestId);
    if (!request) {
      throw new QuoteRequestNotFound();
    }

    const [parties, documents] = await Promise.all([
      this.assembler.partiesOf(request),
      this.documents.listConfirmed([requestId]),
    ]);
    return { request, ...parties, documents };
  }
}
