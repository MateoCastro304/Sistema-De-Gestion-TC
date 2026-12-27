import { Injectable } from '@nestjs/common';
import { WorkOrderRepository } from '../../domain/ports/work-order.repository';

export type QuoteItemWorkOrder = {
  quoteItemId: number;
  id: number;
  code: string;
  status: string;
  delayed: boolean;
  /** `YYYY-MM-DD`. */
  agreedDeliveryDate: string;
};

/** Caso de uso: las órdenes de trabajo de unos ítems de cotización. Lo invoca `quoting` para mostrar la cotización. */
@Injectable()
export class GetWorkOrdersByQuoteItems {
  constructor(private readonly orders: WorkOrderRepository) {}

  async execute(quoteItemIds: number[]): Promise<QuoteItemWorkOrder[]> {
    if (quoteItemIds.length === 0) {
      return [];
    }
    const orders = await this.orders.findByQuoteItemIds(quoteItemIds);
    return orders.map((order) => ({
      quoteItemId: order.getQuoteItemId(),
      id: order.getId() as number,
      code: order.getCode() as string,
      status: order.getStatus().code,
      delayed: order.isDelayed(),
      agreedDeliveryDate: order.getAgreedDeliveryDate(),
    }));
  }
}
