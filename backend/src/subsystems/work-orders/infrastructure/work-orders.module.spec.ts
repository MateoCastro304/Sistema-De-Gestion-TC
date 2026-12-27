import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { PrismaClientProvider } from '../../../shared/infrastructure/prisma/prisma-client.provider';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { TransactionManagerPort } from '../../../shared/transaction/transaction-manager.port';
import { QuotedItemDirectory } from '../core/domain/ports/quoted-item-directory.port';
import { StaffDirectory } from '../core/domain/ports/staff-directory.port';
import { WorkOrderRepository } from '../core/domain/ports/work-order.repository';
import { IdentityStaffDirectoryAdapter } from './acl/identity-staff-directory.adapter';
import { QuotingQuotedItemDirectoryAdapter } from './acl/quoting-quoted-item-directory.adapter';
import { WorkOrdersController } from './http/controllers/work-orders.controller';
import { PrismaWorkOrderRepository } from './persistence/prisma/prisma-work-order.repository';
import { WorkOrdersModule } from './work-orders.module';

/** En lugar de `PrismaModule`: componer el módulo no necesita una base. */
@Global()
@Module({
  providers: [
    { provide: PrismaService, useValue: {} },
    { provide: PrismaClientProvider, useValue: {} },
    { provide: TransactionManagerPort, useValue: {} },
  ],
  exports: [PrismaService, PrismaClientProvider, TransactionManagerPort],
})
class NoDatabaseModule {}

describe('WorkOrdersModule', () => {
  it('resuelve su controlador y enlaza cada puerto con su adaptador', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'solo-test' })] }),
        NoDatabaseModule,
        WorkOrdersModule,
      ],
    }).compile();

    expect(module.get(WorkOrdersController)).toBeDefined();
    expect(module.get(WorkOrderRepository)).toBeInstanceOf(PrismaWorkOrderRepository);
    expect(module.get(QuotedItemDirectory)).toBeInstanceOf(QuotingQuotedItemDirectoryAdapter);
    expect(module.get(StaffDirectory)).toBeInstanceOf(IdentityStaffDirectoryAdapter);
    expect(module.get(ClockPort)).toBeInstanceOf(SystemClock);
    await module.close();
  });

  it('deja programado el control de plazos de entrega todos los días a las 00:05 de Córdoba', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'solo-test' })] }),
        ScheduleModule.forRoot(),
        NoDatabaseModule,
        WorkOrdersModule,
      ],
    }).compile();
    await module.init();

    const job = module.get(SchedulerRegistry).getCronJob('mark-delayed-work-orders');

    expect(job.cronTime.source).toBe('5 0 * * *');
    expect(job.cronTime.timeZone).toBe('America/Argentina/Cordoba');
    await module.close();
  });
});
