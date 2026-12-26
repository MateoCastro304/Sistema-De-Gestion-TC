/** Lo que `quoting` le pide a `work-orders` para un ítem adjudicado (RN33, RN37, RN38). */
export type NewAwardedWorkOrder = {
  quoteItemId: number;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
  hasMaterial: boolean;
  userId: number;
  at: Date;
};

export type CreatedWorkOrder = {
  id: number;
  code: string;
  status: string;
};

/** Crea la orden de trabajo de un ítem adjudicado, en la transacción en curso. */
export abstract class WorkOrderCreator {
  abstract createFor(order: NewAwardedWorkOrder): Promise<CreatedWorkOrder>;
}
