import { QuoteRequest } from '../entities/quote-request.entity';

/** Persistencia de la solicitud de cotización en lo que necesita CU-14: su estado y el número de sus cotizaciones. */
export abstract class QuoteRequestRepository {
  abstract findById(id: number): Promise<QuoteRequest | null>;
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
  /** Guarda el estado de la solicitud. */
  abstract save(request: QuoteRequest): Promise<void>;
}
