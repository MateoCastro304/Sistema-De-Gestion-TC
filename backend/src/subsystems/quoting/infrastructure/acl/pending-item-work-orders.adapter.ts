import { Injectable } from '@nestjs/common';
import { ItemWorkOrder, ItemWorkOrders } from '../../core/domain/ports/item-work-orders.port';

/**
 * Provisorio mientras no exista el subsistema `work-orders` (HU-23): informa que ningún ítem tiene orden de trabajo,
 * así que `workOrderId` llega siempre `null`. Cuando llegue, se reemplaza por el adaptador sobre sus casos de uso.
 */
@Injectable()
export class PendingItemWorkOrdersAdapter extends ItemWorkOrders {
  async findByItemIds(): Promise<ItemWorkOrder[]> {
    return [];
  }
}
