import { Injectable } from '@nestjs/common';
import { QuoteRequest } from '../../../core/domain/entities/quote-request.entity';
import { QuoteRequestRepository } from '../../../core/domain/ports/quote-request.repository';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class QuoteRequestInMemoryRepository implements QuoteRequestRepository {
  private readonly requests = new Map<number, QuoteRequest>();
  private readonly sequences = new Map<number, number>();
  /** Las solicitudes que se leyeron con bloqueo, en orden, para que los specs lo comprueben. */
  readonly lockedReads: number[] = [];

  /** Deja una solicitud ya armada, con el último número de orden que entregó. */
  seed(request: QuoteRequest, lastSequence = 0): QuoteRequest {
    this.requests.set(request.getId(), request);
    this.sequences.set(request.getId(), lastSequence);
    return request;
  }

  /** El último número de orden entregado a la solicitud. */
  lastSequenceOf(requestId: number): number {
    return this.sequences.get(requestId) ?? 0;
  }

  async findById(id: number): Promise<QuoteRequest | null> {
    return this.requests.get(id) ?? null;
  }

  async findByIdForUpdate(id: number): Promise<QuoteRequest | null> {
    this.lockedReads.push(id);
    return this.findById(id);
  }

  async reserveQuotationSequence(requestId: number): Promise<number> {
    const next = this.lastSequenceOf(requestId) + 1;
    this.sequences.set(requestId, next);
    return next;
  }

  async save(request: QuoteRequest): Promise<void> {
    this.requests.set(request.getId(), request);
  }
}
