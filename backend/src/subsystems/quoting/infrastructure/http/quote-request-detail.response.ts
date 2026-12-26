import type {
  QuoteRequestDetail,
  RequestDismissal,
  RequestHistoryEntry,
} from '../../core/application/use-cases/quote-request/get-quote-request.use-case';
import type { StaffRef } from '../../core/domain/ports/staff-directory.port';
import { QuoteRequestResponse, QuoteRequestResponseBody } from './quote-request.response';

type UserBody = { id: number; firstName: string; lastName: string };

export type DismissalBody = { at: string; reason: string; by: UserBody };

export type HistoryEntryBody = {
  at: string;
  quotationCode: string | null;
  from: string | null;
  to: string;
  actor: 'USER' | 'SYSTEM';
  user: UserBody | null;
  reason: string | null;
};

export type QuoteRequestDetailResponseBody = Omit<QuoteRequestResponseBody, 'dismissal'> & {
  dismissal: DismissalBody | null;
  expiredOffersWarning: boolean;
  history: HistoryEntryBody[];
};

export class QuoteRequestDetailResponse {
  static from(detail: QuoteRequestDetail): QuoteRequestDetailResponseBody {
    return {
      ...QuoteRequestResponse.from(detail),
      dismissal: detail.dismissal && QuoteRequestDetailResponse.dismissalOf(detail.dismissal),
      expiredOffersWarning: detail.expiredOffersWarning,
      history: detail.history.map((entry) => QuoteRequestDetailResponse.entryOf(entry)),
    };
  }

  private static dismissalOf({ at, reason, by }: RequestDismissal): DismissalBody {
    return { at: at.toISOString(), reason, by: QuoteRequestDetailResponse.userOf(by) };
  }

  private static entryOf(entry: RequestHistoryEntry): HistoryEntryBody {
    return {
      at: entry.at.toISOString(),
      quotationCode: entry.quotationCode,
      from: entry.from,
      to: entry.to,
      actor: entry.actor,
      user: entry.user && QuoteRequestDetailResponse.userOf(entry.user),
      reason: entry.reason,
    };
  }

  private static userOf({ id, firstName, lastName }: StaffRef): UserBody {
    return { id, firstName, lastName };
  }
}
