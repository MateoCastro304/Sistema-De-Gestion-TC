import { Injectable } from '@nestjs/common';
import { GetWorkOrdersByQuoteItems } from '../../../work-orders/core/application/use-cases/get-work-orders-by-quote-items.use-case';
import { ItemWorkOrder, ItemWorkOrders } from '../../core/domain/ports/item-work-orders.port';

/** Las órdenes de trabajo son de `work-orders`: este adaptador se las pide por ítem. */
@Injectable()
export class WorkOrdersItemWorkOrdersAdapter extends ItemWorkOrders {
  constructor(private readonly getWorkOrders: GetWorkOrdersByQuoteItems) {
    super();
  }

  async findByItemIds(quoteItemIds: number[]): Promise<ItemWorkOrder[]> {
    return await this.getWorkOrders.execute(quoteItemIds);
  }
}
