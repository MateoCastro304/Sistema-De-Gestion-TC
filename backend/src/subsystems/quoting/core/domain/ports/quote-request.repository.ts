import type { QuoteRequest, QuoteRequestStatus } from '../entities/quote-request.entity';
import type { StatusChange } from '../value-objects/status-change.vo';
import type { RequesterKey } from './requester-directory.port';

export type ListQuoteRequestsQuery = {
  page: number;
  limit: number;
  /** Código, encargado, fábrica, N.º de pedido o descripción. */
  search?: string;
  /** Solo las solicitudes asignadas a ese usuario. Un usuario que no es Encargado de Cotización no tiene ninguna. */
  assigneeId?: number;
  /** Encargados que coinciden con `search`: sus solicitudes también se incluyen. */
  matchingRequesters?: RequesterKey[];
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

  /** De la más reciente a la más antigua: por fecha de solicitud y, a igual fecha, por número, descendentes. */
  abstract list(query: ListQuoteRequestsQuery): Promise<QuoteRequestPage>;

  /**
   * Lee la solicitud y bloquea su fila hasta que termina la transacción: otra que la quiera bloquear o cambiar espera.
   * Sirve para decidir el estado de la solicitud a partir de lo que tiene, sin que una cotización creada en el medio
   * lo deje desactualizado. Tiene que llamarse dentro de una transacción.
   */
  abstract findByIdForUpdate(id: number): Promise<QuoteRequest | null>;

  /**
   * Entrega el número de orden de la próxima cotización de la solicitud (RN04). Lo incrementa la base en un solo
   * paso, así que dos pedidos simultáneos reciben números distintos, y un número entregado no se vuelve a usar aunque
   * la cotización se elimine. Tiene que llamarse dentro de la transacción que crea la cotización.
   */
  abstract reserveQuotationSequence(requestId: number): Promise<number>;

  /** Guarda el estado de la solicitud, y nada más. */
  abstract save(request: QuoteRequest): Promise<void>;

  /**
   * Guarda el cambio de estado y lo registra en el historial (RN49), solo si la solicitud sigue en el estado de
   * partida: es una escritura condicional. Devuelve si escribió.
   */
  abstract saveStatusChange(requestId: number, change: StatusChange<QuoteRequestStatus>): Promise<boolean>;
}
