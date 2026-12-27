import { NewQuotation, Quotation, QuotationStatus } from '../entities/quotation.entity';
import { StatusChange } from '../value-objects/status-change.vo';

/** Persistencia de la cotización con sus ítems y componentes. */
export abstract class QuotationRepository {
  abstract findById(id: number): Promise<Quotation | null>;
  /** Guarda una cotización nueva, en borrador y sin ítems, y la devuelve con su id. */
  abstract create(draft: NewQuotation): Promise<Quotation>;
  /**
   * Guarda el estado de la cotización: sus datos generales, su estado y fechas, inserta los ítems nuevos, actualiza
   * los modificados y elimina los que ya no están. Guarda también los costos, los precios y los totales calculados.
   * Devuelve la cotización con los ids de los ítems nuevos.
   */
  abstract save(quotation: Quotation): Promise<Quotation>;
  /** Elimina la cotización con sus ítems, componentes y vínculos a archivos. Los archivos se conservan. */
  abstract delete(quotationId: number): Promise<void>;
  /** Todas las cotizaciones de la solicitud, en cualquier estado, por id. */
  abstract findByRequest(requestId: number): Promise<Quotation[]>;
  /**
   * Como `delete`, pero solo si la cotización sigue en borrador: es una escritura condicional, así que no borra una que
   * otro pedido emitió después de leerla. Devuelve si borró.
   */
  abstract deleteDraft(quotationId: number): Promise<boolean>;
  /** Cuántas cotizaciones tiene la solicitud. */
  abstract countByRequest(requestId: number): Promise<number>;
  /** En cuántos ítems, de cualquier cotización, figura la pieza (RN47). */
  abstract countItemsUsingPart(partId: number): Promise<number>;
  /** En cuántos ítems, de cualquier cotización y en cualquier estado, figura cada pieza. Las que no figuran, con 0. */
  abstract countItemsByPart(partIds: number[]): Promise<Map<number, number>>;
  /** Cuántas cotizaciones emitidas (no borradores) tiene cada pieza. Las que no tienen, figuran con 0. */
  abstract countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>>;
  /**
   * Las cotizaciones cotizadas cuyo vencimiento es anterior a `today` (`YYYY-MM-DD`), por id. Es una condición sobre
   * lo pendiente, no sobre un día puntual: incluye las que una corrida omitida dejó sin vencer.
   */
  abstract findIdsToExpire(today: string): Promise<number[]>;
  /** Los estados de todas las cotizaciones de la solicitud. */
  abstract statusesByRequest(requestId: number): Promise<QuotationStatus[]>;
  /**
   * Guarda el cambio de estado y lo registra en el historial (RN49), solo si la cotización sigue en el estado de
   * partida: es una escritura condicional, así que dos corridas no lo aplican dos veces. Devuelve si escribió.
   */
  abstract saveStatusChange(quotationId: number, change: StatusChange<QuotationStatus>): Promise<boolean>;
}
