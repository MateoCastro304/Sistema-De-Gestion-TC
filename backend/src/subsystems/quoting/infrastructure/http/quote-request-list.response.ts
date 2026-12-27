import type {
  QuoteRequestSummary,
  QuoteRequestSummaryPage,
} from '../../core/application/use-cases/quote-request/list-quote-requests.use-case';
import type { QuoteRequestStatus } from '../../core/domain/entities/quote-request.entity';
import type { DocumentType } from '../../core/domain/value-objects/document-type';
import { QuoteAssigneeResponse, QuoteAssigneeResponseBody } from './quote-assignee.response';

export type QuoteRequestSummaryResponseBody = {
  id: number;
  number: number;
  code: string;
  status: QuoteRequestStatus;
  requestDate: string;
  customerReference: string | null;
  description: string;
  manager: { factoryId: string; id: string; firstName: string; lastName: string | null };
  factory: { id: string; legalName: string; code: string };
  assignee: QuoteAssigneeResponseBody;
  documentCounts: Record<DocumentType, number>;
  expiredOffersWarning: boolean;
};

export type QuoteRequestListResponseBody = {
  items: QuoteRequestSummaryResponseBody[];
  total: number;
  page: number;
  limit: number;
};

export class QuoteRequestListResponse {
  static from(result: QuoteRequestSummaryPage): QuoteRequestListResponseBody {
    return {
      items: result.items.map((item) => QuoteRequestListResponse.summaryOf(item)),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  private static summaryOf(summary: QuoteRequestSummary): QuoteRequestSummaryResponseBody {
    const { request, factory, manager, assignee, documentCounts, expiredOffersWarning } = summary;
    const details = request.getDetails();
    return {
      id: request.getId(),
      number: request.getNumber()!,
      code: request.getCode()!,
      status: request.getStatus(),
      requestDate: details.getRequestDate(),
      customerReference: details.getCustomerReference(),
      description: details.getDescription(),
      manager: {
        factoryId: String(factory.id),
        id: String(manager.id),
        firstName: manager.firstName,
        lastName: manager.lastName,
      },
      factory: { id: String(factory.id), legalName: factory.legalName, code: factory.code },
      assignee: QuoteAssigneeResponse.from(assignee),
      documentCounts,
      expiredOffersWarning,
    };
  }
}
