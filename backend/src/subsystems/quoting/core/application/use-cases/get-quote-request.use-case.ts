import { Injectable } from '@nestjs/common';
import type { QuoteRequest } from '../../domain/entities/quote-request.entity';
import { QuoteRequestNotFound } from '../../domain/errors/quote-request-not-found.error';
import { QuotationListReader } from '../../domain/ports/quotation-list-reader.port';
import { QuoteRequestRepository } from '../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../domain/ports/request-documents.port';
import { StaffDirectory, StaffRef } from '../../domain/ports/staff-directory.port';
import { QuoteRequestAssembler, QuoteRequestParties } from '../quote-request-assembler';

/** El resumen de una cotización que muestra el detalle de su solicitud. */
export type RequestQuotationSummary = {
  id: number;
  code: string;
  status: string;
  responsible: StaffRef;
  itemCount: number;
  currency: string;
  /** `null` si la cotización no tiene ítems. */
  finalPrice: number | null;
  expiresAt: string | null;
};

export type QuoteRequestDetail = QuoteRequestParties & {
  request: QuoteRequest;
  documents: RequestDocument[];
  quotations: RequestQuotationSummary[];
};

@Injectable()
export class GetQuoteRequest {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly assembler: QuoteRequestAssembler,
    private readonly documents: RequestDocuments,
    private readonly quotations: QuotationListReader,
    private readonly staff: StaffDirectory,
  ) {}

  async execute(requestId: number): Promise<QuoteRequestDetail> {
    const request = await this.requests.findById(requestId);
    if (!request) {
      throw new QuoteRequestNotFound(requestId);
    }

    const [parties, documents, quotations] = await Promise.all([
      this.assembler.partiesOf(request),
      this.documents.listConfirmed([requestId]),
      this.quotationsOf(requestId),
    ]);
    return { request, ...parties, documents, quotations };
  }

  /** Por número de orden, con el nombre de quien creó cada una (pedido una vez por usuario). */
  private async quotationsOf(requestId: number): Promise<RequestQuotationSummary[]> {
    const records = await this.quotations.ofRequest(requestId);
    const userIds = [...new Set(records.map((record) => record.responsibleUserId))];
    const users = new Map(await Promise.all(userIds.map(async (id) => [id, await this.staff.user(id)] as const)));

    return records.map((record) => ({
      id: record.id,
      code: record.code,
      status: record.status,
      responsible: users.get(record.responsibleUserId)!,
      itemCount: record.itemCount,
      currency: record.currency,
      finalPrice: record.finalPrice,
      expiresAt: record.expiresAt,
    }));
  }
}
