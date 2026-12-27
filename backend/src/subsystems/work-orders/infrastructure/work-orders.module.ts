import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { QuotingModule } from '../../quoting/infrastructure/quoting.module';
import { GetWorkOrderDetail } from '../core/application/use-cases/get-work-order-detail.use-case';
import { ListWorkOrders } from '../core/application/use-cases/list-work-orders.use-case';
import { MarkDelayedWorkOrders } from '../core/application/use-cases/mark-delayed-work-orders.use-case';
import { QuotedItemDirectory } from '../core/domain/ports/quoted-item-directory.port';
import { StaffDirectory } from '../core/domain/ports/staff-directory.port';
import { WorkOrderRepository } from '../core/domain/ports/work-order.repository';
import { IdentityStaffDirectoryAdapter } from './acl/identity-staff-directory.adapter';
import { QuotingQuotedItemDirectoryAdapter } from './acl/quoting-quoted-item-directory.adapter';
import { WorkOrdersController } from './http/controllers/work-orders.controller';
import { PrismaWorkOrderRepository } from './persistence/prisma/prisma-work-order.repository';
import { MarkDelayedWorkOrdersScheduler } from './scheduler/mark-delayed-work-orders.scheduler';

/**
 * Consulta de las órdenes de trabajo (CU-19): listado con indicadores y detalle, y el control diario que marca las
 * demoradas (CU-29). Lo que necesita de `quoting` (el ítem cotizado) y de `identity` (los usuarios del historial) pasa
 * por sus puertos, con un adaptador en `acl/`. El alta de una orden está en `WorkOrderRegistryModule`.
 */
@Module({
  imports: [QuotingModule, IdentityModule],
  controllers: [WorkOrdersController],
  providers: [
    ListWorkOrders,
    GetWorkOrderDetail,
    MarkDelayedWorkOrders,
    MarkDelayedWorkOrdersScheduler,
    { provide: WorkOrderRepository, useClass: PrismaWorkOrderRepository },
    { provide: QuotedItemDirectory, useClass: QuotingQuotedItemDirectoryAdapter },
    { provide: StaffDirectory, useClass: IdentityStaffDirectoryAdapter },
    {
      provide: ClockPort,
      useFactory: (config: ConfigService) => new SystemClock(config.get<string>('APP_TIMEZONE') || undefined),
      inject: [ConfigService],
    },
  ],
})
export class WorkOrdersModule {}
