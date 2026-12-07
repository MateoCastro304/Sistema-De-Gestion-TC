import type { QuoteRequest } from '../entities/quote-request.entity';

export type ListQuoteRequestsQuery = {
  page: number;
  limit: number;
  /** Código, encargado, fábrica, N.º de pedido o descripción. */
  search?: string;
};

export type QuoteRequestPage = {
  items: QuoteRequest[];
  total: number;
};

export abstract class QuoteRequestRepository {
  /**
   * Guarda una solicitud nueva y le asigna el número correlativo. Dos altas
   * simultáneas reciben números distintos (RN04).
   */
  abstract add(request: QuoteRequest): Promise<QuoteRequest>;

  abstract findById(id: number): Promise<QuoteRequest | null>;

  /** De la más reciente a la más antigua (por número, descendente). */
  abstract list(query: ListQuoteRequestsQuery): Promise<QuoteRequestPage>;
}
