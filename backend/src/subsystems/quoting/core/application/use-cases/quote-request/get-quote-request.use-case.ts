import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import type { QuoteRequest } from '../../../domain/entities/quote-request.entity';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { ExpiredOffersPolicy } from '../../../domain/expired-offers-policy';
import { QuotationListReader } from '../../../domain/ports/quotation-list-reader.port';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../../domain/ports/request-documents.port';
import { RequestHistoryReader, RequestHistoryRecord } from '../../../domain/ports/request-history-reader.port';
import { StaffDirectory, StaffRef } from '../../../domain/ports/staff-directory.port';
import { QuoteRequestAssembler, QuoteRequestParties } from '../../quote-request-assembler';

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

export type RequestDismissal = {
  at: Date;
  reason: string;
  by: StaffRef;
};

export type RequestHistoryEntry = {
  at: Date;
  quotationCode: string | null;
  from: string | null;
  to: string;
  actor: 'USER' | 'SYSTEM';
  user: StaffRef | null;
  reason: string | null;
};

export type QuoteRequestDetail = QuoteRequestParties & {
  request: QuoteRequest;
  documents: RequestDocument[];
  quotations: RequestQuotationSummary[];
  dismissal: RequestDismissal | null;
  expiredOffersWarning: boolean;
  history: RequestHistoryEntry[];
};

@Injectable()
export class GetQuoteRequest {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly assembler: QuoteRequestAssembler,
    private readonly documents: RequestDocuments,
    private readonly quotations: QuotationListReader,
    private readonly staff: StaffDirectory,
    private readonly history: RequestHistoryReader,
    private readonly clock: ClockPort,
  ) {}

  async execute(requestId: number): Promise<QuoteRequestDetail> {
    const request = await this.requests.findById(requestId);
    if (!request) {
      throw new QuoteRequestNotFound(requestId);
    }

    const [parties, documents, quotationRecords, changes] = await Promise.all([
      this.assembler.partiesOf(request),
      this.documents.listConfirmed([requestId]),
      this.quotations.ofRequest(requestId),
      this.history.ofRequest(requestId),
    ]);
    const users = await this.usersOf([
      ...quotationRecords.map((record) => record.responsibleUserId),
      ...changes.map((change) => change.changedByUserId),
    ]);
    const user = (userId: number): StaffRef => users.get(userId)!;

    return {
      request,
      ...parties,
      documents,
      quotations: quotationRecords.map((record) => ({
        id: record.id,
        code: record.code,
        status: record.status,
        responsible: user(record.responsibleUserId),
        itemCount: record.itemCount,
        currency: record.currency,
        finalPrice: record.finalPrice,
        expiresAt: record.expiresAt,
      })),
      dismissal: this.dismissalOf(request, changes, users),
      expiredOffersWarning: ExpiredOffersPolicy.applies(request.getStatus(), quotationRecords, this.clock.today()),
      history: changes.map((change) => ({
        at: change.at,
        quotationCode: change.quotationCode,
        from: change.from,
        to: change.to,
        actor: change.changedByUserId === null ? 'SYSTEM' : 'USER',
        user: change.changedByUserId === null ? null : user(change.changedByUserId),
        reason: change.reason,
      })),
    };
  }

  private dismissalOf(
    request: QuoteRequest,
    changes: RequestHistoryRecord[],
    users: Map<number, StaffRef>,
  ): RequestDismissal | null {
    if (request.getStatus() !== 'DISMISSED') {
      return null;
    }
    const change = changes.findLast((candidate) => candidate.quotationCode === null && candidate.to === 'DISMISSED');
    if (!change || change.changedByUserId === null) {
      return null;
    }
    // El contrato define `reason` como texto no nulo y el alta de la desestimación exige un motivo: una fila sin motivo es un dato
    // inconsistente, y se devuelve `''` sin más.
    return { at: change.at, reason: change.reason ?? '', by: users.get(change.changedByUserId)! };
  }

  private async usersOf(userIds: Array<number | null>): Promise<Map<number, StaffRef>> {
    const ids = [...new Set(userIds.filter((id): id is number => id !== null))];
    return new Map(await Promise.all(ids.map(async (id) => [id, await this.staff.user(id)] as const)));
  }
}
