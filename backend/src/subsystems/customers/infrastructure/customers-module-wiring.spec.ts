import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CustomersModule } from './customers.module';
import { CreateFactory } from '../core/application/use-cases/create-factory.use-case';
import { DeactivateFactory } from '../core/application/use-cases/deactivate-factory.use-case';
import { CreateManager } from '../core/application/use-cases/create-manager.use-case';
import { CreateCategory } from '../core/application/use-cases/create-category.use-case';
import { FactoryRepository } from '../core/domain/ports/factory.repository';
import { ManagerRepository } from '../core/domain/ports/manager.repository';
import { CategoriesRepository } from '../core/domain/ports/categories.repository';
import { FactoryActiveQuotationsPort } from '../core/domain/ports/factory-active-quotations.port';
import { PartRepository } from '../core/domain/ports/part.repository';
import { PartInMemoryRepository } from './persistence/in-memory/part.repository';
import { FactoryInMemoryRepository } from './persistence/in-memory/factory.repository';
import { ManagerInMemoryRepository } from './persistence/in-memory/managers.repository';
import { CategoriesInMemoryRepository } from './persistence/in-memory/categories-in-memory.repository';
import { FactoryActiveQuotationsFake } from './persistence/in-memory/factory-active-quotations.fake';
import { ClockPort } from '../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../shared/transaction/transaction-manager.port';
import { InMemoryTransactionManager } from '../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { FixedClock } from './persistence/in-memory/customers-world';

// En la aplicación, PrismaModule (global) entrega la transacción: acá la reemplaza una en memoria.
@Global()
@Module({
  providers: [{ provide: TransactionManagerPort, useClass: InMemoryTransactionManager }],
  exports: [TransactionManagerPort],
})
class FakeTransactionModule {}

const buildModule = () =>
  Test.createTestingModule({ imports: [FakeTransactionModule, CustomersModule] })
    .overrideProvider(FactoryRepository)
    .useClass(FactoryInMemoryRepository)
    .overrideProvider(ManagerRepository)
    .useClass(ManagerInMemoryRepository)
    .overrideProvider(CategoriesRepository)
    .useClass(CategoriesInMemoryRepository)
    .overrideProvider(PartRepository)
    .useClass(PartInMemoryRepository)
    .overrideProvider(FactoryActiveQuotationsPort)
    .useClass(FactoryActiveQuotationsFake)
    .overrideProvider(ClockPort)
    .useValue(new FixedClock())
    .compile();

describe('CustomersModule wiring (rubro + encargado + fábrica, un solo subsystem)', () => {
  it('la baja de una fábrica da de baja a sus encargados activos', async () => {
    const moduleRef = await buildModule();
    const category = await moduleRef.get(CreateCategory).execute({ name: 'Categoria Test' });
    const { factory } = await moduleRef.get(CreateFactory).execute({
      legalName: 'Fabrica Test',
      code: 'FTE',
      cuit: '30-71234567-1',
      categoryId: category.getId() as number,
    });
    const factoryId = factory.getId() as number;
    const manager = await moduleRef
      .get(CreateManager)
      .execute(factoryId, { firstName: 'Encargado', lastName: 'Test', mail: 'encargado@test.com' });

    await moduleRef.get(DeactivateFactory).execute(factoryId, { userId: 1 });

    const saved = await moduleRef.get(ManagerRepository).findById(factoryId, manager.getId() as number);
    expect(saved?.isActive()).toBe(false);
  });
});
