import { Module } from '@nestjs/common';
import { CreateWorkOrder } from '../core/application/use-cases/create-work-order.use-case';
import { GetWorkOrdersByQuoteItems } from '../core/application/use-cases/get-work-orders-by-quote-items.use-case';
import { WorkOrderRepository } from '../core/domain/ports/work-order.repository';
import { PrismaWorkOrderRepository } from './persistence/prisma/prisma-work-order.repository';

/**
 * El alta de las órdenes de trabajo y su lectura por ítem: lo que `quoting` necesita al registrar la orden de compra de
 * una cotización (CU-23) y al mostrarla. Va aparte de `WorkOrdersModule` porque ese importa `QuotingModule`: este no
 * depende de ningún subsistema, y así los módulos no forman un ciclo.
 */
@Module({
  providers: [
    CreateWorkOrder,
    GetWorkOrdersByQuoteItems,
    { provide: WorkOrderRepository, useClass: PrismaWorkOrderRepository },
  ],
  exports: [CreateWorkOrder, GetWorkOrdersByQuoteItems],
})
export class WorkOrderRegistryModule {}
