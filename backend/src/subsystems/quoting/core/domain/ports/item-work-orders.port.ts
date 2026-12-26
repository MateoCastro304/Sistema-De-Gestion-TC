/** La orden de trabajo de un ítem adjudicado, tal como la muestra la cotización (contrato §3.16). */
export type ItemWorkOrder = {
  quoteItemId: number;
  id: number;
  code: string;
  status: string;
  delayed: boolean;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
};

/** Las órdenes de trabajo de los ítems de una cotización, que son de `work-orders`. */
export abstract class ItemWorkOrders {
  /** Las de esos ítems; los que no se adjudicaron no tienen. */
  abstract findByItemIds(quoteItemIds: number[]): Promise<ItemWorkOrder[]>;
}
