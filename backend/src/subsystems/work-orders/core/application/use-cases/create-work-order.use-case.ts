import { Injectable } from '@nestjs/common';
import { WorkOrder } from '../../domain/entities/work-order.entity';
import { WorkOrderRepository } from '../../domain/ports/work-order.repository';

export type CreateWorkOrderInput = {
  quoteItemId: number;
  /** `YYYY-MM-DD`: la fecha de la orden de compra más el plazo del ítem, en días hábiles (RN38). */
  agreedDeliveryDate: string;
  /** El ítem, o alguno de sus componentes, tiene material cotizado (RN37). */
  hasMaterial: boolean;
  userId: number;
  at: Date;
};

export type CreatedWorkOrder = {
  id: number;
  code: string;
  status: string;
};

/**
 * Caso de uso: crear la orden de trabajo de un ítem adjudicado (CU-23, RN33, RN37). Lo invoca `quoting` al registrar
 * la orden de compra y corre en su transacción: la orden nace con su estado inicial y su historial empieza con él.
 */
@Injectable()
export class CreateWorkOrder {
  constructor(private readonly orders: WorkOrderRepository) {}

  async execute(input: CreateWorkOrderInput): Promise<CreatedWorkOrder> {
    const saved = await this.orders.add(
      WorkOrder.create({
        quoteItemId: input.quoteItemId,
        agreedDeliveryDate: input.agreedDeliveryDate,
        hasMaterial: input.hasMaterial,
        userId: input.userId,
        at: input.at,
      }),
    );
    return { id: saved.getId() as number, code: saved.getCode() as string, status: saved.getStatus().code };
  }
}
