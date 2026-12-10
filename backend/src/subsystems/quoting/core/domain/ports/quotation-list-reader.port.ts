/** Los filtros de la consulta de cotizaciones, ya normalizados. Los textos llegan como clave (sin mayúsculas ni acentos). */
export type QuotationListFilter = {
  factoryId?: number;
  managerId?: number;
  /** Ids de pieza: la cotización entra si algún ítem es de una de ellas. */
  partIds?: number[];
  status?: string;
  responsibleId?: number;
  /** Clave de la descripción de la solicitud. */
  descriptionKey?: string;
  requestDateFrom?: string;
  requestDateTo?: string;
};

/** Una cotización de la lista, con referencias (ids) a lo que es de otros subsistemas. */
export type QuotationListRecord = {
  id: number;
  code: string;
  status: string;
  request: { id: number; code: string; requestDate: string; description: string };
  managerFactoryId: number;
  managerId: number;
  responsibleUserId: number;
  currency: string;
  itemCount: number;
  /** `null` si la cotización no tiene ítems. */
  finalPrice: number | null;
  expiresAt: string | null;
};

/** Lee de la base propia la lista de cotizaciones y quiénes las crearon. */
export abstract class QuotationListReader {
  /** Ordenadas por fecha de solicitud, número de solicitud y número de orden, de la más reciente a la más antigua. */
  abstract search(
    filter: QuotationListFilter,
    page: { page: number; limit: number },
  ): Promise<{ records: QuotationListRecord[]; total: number }>;
  /** Las cotizaciones de una solicitud, por número de orden (el resumen del detalle de la solicitud). */
  abstract ofRequest(requestId: number): Promise<QuotationListRecord[]>;
  /** Los ids de los usuarios que crearon al menos una cotización, sin repetir. */
  abstract responsibleIds(): Promise<number[]>;
}
