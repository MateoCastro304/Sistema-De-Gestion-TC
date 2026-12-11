import { NewQuotation, Quotation } from '../entities/quotation.entity';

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
  /** Cuántas cotizaciones tiene la solicitud. */
  abstract countByRequest(requestId: number): Promise<number>;
  /** En cuántos ítems, de cualquier cotización, figura la pieza (RN47). */
  abstract countItemsUsingPart(partId: number): Promise<number>;
  /** En cuántos ítems, de cualquier cotización y en cualquier estado, figura cada pieza. Las que no figuran, con 0. */
  abstract countItemsByPart(partIds: number[]): Promise<Map<number, number>>;
  /** Cuántas cotizaciones emitidas (no borradores) tiene cada pieza. Las que no tienen, figuran con 0. */
  abstract countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>>;
}
