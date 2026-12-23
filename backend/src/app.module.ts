import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { IdentityModule } from './subsystems/identity/infrastructure/identity.module';
import { CustomersModule } from './subsystems/customers/infrastructure/customers.module';
import { TechnicalCatalogModule } from './subsystems/technical-catalog/infrastructure/technical-catalog.module';
import { QuotingModule } from './subsystems/quoting/infrastructure/quoting.module';
import { SuppliersModule } from './subsystems/supplier/infrastructure/suppliers.module';
import { FilesModule } from './subsystems/files/infrastructure/files.module';
import { WorkOrdersModule } from './subsystems/work-orders/infrastructure/work-orders.module';

import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
    }),
    // Enciende las tareas programadas de los subsistemas (sus `infrastructure/scheduler/`).
    ScheduleModule.forRoot(),
    PrismaModule,
    HealthModule,
    IdentityModule,
    CustomersModule,
    SuppliersModule,
    TechnicalCatalogModule,
    FilesModule,
    WorkOrdersModule,
    QuotingModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
