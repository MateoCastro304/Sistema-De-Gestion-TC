/** Un cambio de estado de la cotización (RN49). `changedByUserId` es `null` cuando lo hizo el sistema. */
export type QuotationHistoryRecord = {
  at: Date;
  from: string | null;
  to: string;
  changedByUserId: number | null;
  reason: string | null;
};

/** Lee de la base propia los cambios de estado de una cotización, del más antiguo al más reciente. */
export abstract class QuotationHistoryReader {
  abstract ofQuotation(quotationId: number): Promise<QuotationHistoryRecord[]>;
}
