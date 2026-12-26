import { Module } from '@nestjs/common';
import { CreateWorkOrder } from '../core/application/use-cases/create-work-order.use-case';
import { GetWorkOrdersByQuoteItems } from '../core/application/use-cases/get-work-orders-by-quote-items.use-case';
import { WorkOrderRepository } from '../core/domain/ports/work-order.repository';
import { PrismaWorkOrderRepository } from './persistence/prisma/prisma-work-order.repository';

/**
 * Órdenes de trabajo. Por ahora `quoting` las crea al registrar la orden de compra de una cotización (CU-23) y las
 * consulta para mostrarla: exporta únicamente esos dos casos de uso.
 */
@Module({
  providers: [
    CreateWorkOrder,
    GetWorkOrdersByQuoteItems,
    { provide: WorkOrderRepository, useClass: PrismaWorkOrderRepository },
  ],
  exports: [CreateWorkOrder, GetWorkOrdersByQuoteItems],
})
export class WorkOrdersModule {}
