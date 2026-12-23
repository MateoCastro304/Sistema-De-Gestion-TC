import {
  QuoteRequest,
  QuoteRequestSnapshot,
  QuoteRequestStatus,
} from '../../../core/domain/entities/quote-request.entity';
import { StatusChange } from '../../../core/domain/value-objects/status-change.vo';
import { QuoteRequestNotFound } from '../../../core/domain/errors/quote-request-not-found.error';
import {
  ListQuoteRequestsQuery,
  QuoteRequestPage,
  QuoteRequestRepository,
} from '../../../core/domain/ports/quote-request.repository';

/** Fake para los tests unitarios. Guarda copias, como lo haría una base. */
export class InMemoryQuoteRequestRepository extends QuoteRequestRepository {
  private readonly rows: QuoteRequestSnapshot[] = [];
  private readonly sequences = new Map<number, number>();
  /** Las solicitudes que se leyeron con bloqueo, en orden, para que los specs lo comprueben. */
  readonly lockedReads: number[] = [];
  /** Los cambios de estado registrados, en orden, para que los specs los comprueben. */
  readonly statusChanges: { requestId: number; change: StatusChange<QuoteRequestStatus> }[] = [];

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

  /**
   * Para preparar solicitudes en un estado que el alta no produce, con el último
   * número de orden de cotización que entregaron.
   */
  seed(snapshot: QuoteRequestSnapshot, lastSequence = 0): void {
    this.rows.push(snapshot);
    this.sequences.set(snapshot.id, lastSequence);
  }

  /** El último número de orden de cotización entregado a la solicitud. */
  lastSequenceOf(requestId: number): number {
    return this.sequences.get(requestId) ?? 0;
  }

  findById(id: number): Promise<QuoteRequest | null> {
    const row = this.rows.find((candidate) => candidate.id === id);
    return Promise.resolve(row ? QuoteRequest.reconstruct(row) : null);
  }

  findByIdForUpdate(id: number): Promise<QuoteRequest | null> {
    this.lockedReads.push(id);
    return this.findById(id);
  }

  reserveQuotationSequence(requestId: number): Promise<number> {
    if (!this.rows.some((row) => row.id === requestId)) {
      return Promise.reject(new QuoteRequestNotFound(requestId));
    }
    const next = this.lastSequenceOf(requestId) + 1;
    this.sequences.set(requestId, next);
    return Promise.resolve(next);
  }

  /** Como la base: solo escribe el estado. */
  save(request: QuoteRequest): Promise<void> {
    const row = this.rows.find((candidate) => candidate.id === request.getId());
    if (row) {
      row.status = request.getStatus();
    }
    return Promise.resolve();
  }

  /** Como la base: escribe solo si la solicitud sigue en el estado de partida. */
  saveStatusChange(requestId: number, change: StatusChange<QuoteRequestStatus>): Promise<boolean> {
    const row = this.rows.find((candidate) => candidate.id === requestId);
    if (!row || row.status !== change.getFrom()) {
      return Promise.resolve(false);
    }
    row.status = change.getTo();
    this.statusChanges.push({ requestId, change });
    return Promise.resolve(true);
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
      .filter((row) => query.assigneeId === undefined || row.assigneeId === query.assigneeId)
      .sort((a, b) => b.details.getRequestDate().localeCompare(a.details.getRequestDate()) || b.number - a.number);
    const start = (query.page - 1) * query.limit;

    return Promise.resolve({
      items: found.slice(start, start + query.limit).map((row) => QuoteRequest.reconstruct(row)),
      total: found.length,
    });
  }
}
