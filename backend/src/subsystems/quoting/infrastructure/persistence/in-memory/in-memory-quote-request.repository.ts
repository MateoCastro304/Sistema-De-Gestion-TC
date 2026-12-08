import { QuoteRequest, QuoteRequestSnapshot } from '../../../core/domain/entities/quote-request.entity';
import {
  ListQuoteRequestsQuery,
  QuoteRequestPage,
  QuoteRequestRepository,
} from '../../../core/domain/ports/quote-request.repository';

/** Fake para los tests unitarios. */
export class InMemoryQuoteRequestRepository extends QuoteRequestRepository {
  private readonly rows: QuoteRequestSnapshot[] = [];

  add(request: QuoteRequest): Promise<QuoteRequest> {
    const number = this.rows.reduce((max, row) => Math.max(max, row.number), 0) + 1;
    const row: QuoteRequestSnapshot = {
      id: number,
      number,
      status: request.getStatus(),
      details: request.getDetails(),
      factoryId: request.getFactoryId(),
      managerId: request.getManagerId(),
      assigneeId: request.getAssigneeId(),
      createdByUserId: request.getCreatedByUserId(),
      createdAt: request.getCreatedAt(),
    };
    this.rows.push(row);
    return Promise.resolve(QuoteRequest.reconstruct(row));
  }

  /** Para preparar solicitudes en un estado que el alta no produce. */
  seed(snapshot: QuoteRequestSnapshot): void {
    this.rows.push(snapshot);
  }

  findById(id: number): Promise<QuoteRequest | null> {
    const row = this.rows.find((candidate) => candidate.id === id);
    return Promise.resolve(row ? QuoteRequest.reconstruct(row) : null);
  }

  list(query: ListQuoteRequestsQuery): Promise<QuoteRequestPage> {
    const search = query.search?.toLowerCase() ?? '';
    const requesters = query.matchingRequesters ?? [];
    const found = this.rows
      .filter(
        (row) =>
          [`COT-${row.number}`, row.details.getCustomerReference() ?? '', row.details.getDescription()].some((text) =>
            text.toLowerCase().includes(search),
          ) || requesters.some((key) => key.factoryId === row.factoryId && key.managerId === row.managerId),
      )
      .sort((a, b) => b.number - a.number);
    const start = (query.page - 1) * query.limit;

    return Promise.resolve({
      items: found.slice(start, start + query.limit).map((row) => QuoteRequest.reconstruct(row)),
      total: found.length,
    });
  }
}
