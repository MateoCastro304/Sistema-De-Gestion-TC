import { Injectable } from '@nestjs/common';
import { CreateWorkOrder } from '../../../work-orders/core/application/use-cases/create-work-order.use-case';
import {
  CreatedWorkOrder,
  NewAwardedWorkOrder,
  WorkOrderCreator,
} from '../../core/domain/ports/work-order-creator.port';

/** Las órdenes de trabajo son de `work-orders`: este adaptador le pide crear la de cada ítem adjudicado. */
@Injectable()
export class WorkOrdersCreatorAdapter extends WorkOrderCreator {
  constructor(private readonly createWorkOrder: CreateWorkOrder) {
    super();
  }

  async createFor(order: NewAwardedWorkOrder): Promise<CreatedWorkOrder> {
    return await this.createWorkOrder.execute(order);
  }
}
