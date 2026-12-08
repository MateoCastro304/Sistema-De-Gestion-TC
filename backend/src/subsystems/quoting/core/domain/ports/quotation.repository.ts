import { Quotation } from '../entities/quotation.entity';

/** Persistencia de la cotización con sus ítems y componentes. */
export abstract class QuotationRepository {
  abstract findById(id: number): Promise<Quotation | null>;
  /**
   * Guarda el estado de la cotización: inserta los ítems nuevos, actualiza los modificados y elimina los que ya
   * no están. Guarda también los costos, los precios y los totales calculados. Devuelve la cotización con los
   * ids de los ítems nuevos.
   */
  abstract save(quotation: Quotation): Promise<Quotation>;
  /** En cuántos ítems, de cualquier cotización, figura la pieza (RN47). */
  abstract countItemsUsingPart(partId: number): Promise<number>;
  /** Cuántas cotizaciones emitidas (no borradores) tiene cada pieza. Las que no tienen, figuran con 0. */
  abstract countIssuedQuotationsByPart(partIds: number[]): Promise<Map<number, number>>;
}
