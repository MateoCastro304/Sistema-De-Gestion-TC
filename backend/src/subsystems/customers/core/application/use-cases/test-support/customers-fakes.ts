import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { InMemoryTransactionManager } from '../../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { FactoryInMemoryRepository } from '../../../../infrastructure/persistence/in-memory/factory.repository';
import { ManagerInMemoryRepository } from '../../../../infrastructure/persistence/in-memory/managers.repository';
import { CategoriesInMemoryRepository } from '../../../../infrastructure/persistence/in-memory/categories-in-memory.repository';
import { FactoryActiveQuotationsFake } from '../../../../infrastructure/persistence/in-memory/factory-active-quotations.fake';
import { Category } from '../../../domain/entities/category';
import { Factory } from '../../../domain/entities/factory';
import { Manager } from '../../../domain/entities/manager';

export const T0 = new Date('2026-12-01T10:00:00.000Z');
export const VALID_CUIT = '30-71234567-1';

export class FixedClock extends ClockPort {
  constructor(private current: Date = T0) {
    super();
  }
  now(): Date {
    return this.current;
  }
  today(): string {
    return this.current.toISOString().slice(0, 10);
  }
  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999Z`);
  }
  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * 86_400_000);
  }
}

/** Todo lo que necesitan los specs de los casos de uso de fábricas y encargados. */
export class CustomersWorld {
  readonly clock = new FixedClock();
  readonly transactions = new InMemoryTransactionManager();
  readonly factories = new FactoryInMemoryRepository();
  readonly managers = new ManagerInMemoryRepository(this.factories);
  readonly categories = new CategoriesInMemoryRepository();
  readonly quotations = new FactoryActiveQuotationsFake();

  async activeCategory(name = 'Metalúrgica'): Promise<Category> {
    return await this.categories.save(Category.create(name));
  }

  async factory(
    overrides: { code?: string; cuit?: string | null; name?: string; categoryId?: number } = {},
  ): Promise<Factory> {
    const categoryId = overrides.categoryId ?? (await this.activeCategory()).getId();
    return await this.factories.save(
      Factory.create({
        code: overrides.code ?? 'EDA',
        cuit: overrides.cuit === undefined ? VALID_CUIT : overrides.cuit,
        name: overrides.name ?? 'EDASA',
        address: null,
        paymentTerms: null,
        categoryId: categoryId as number,
        now: T0,
      }),
    );
  }

  async manager(factoryId: number, mail = 'laura@edasa.com', name = 'Laura', lastName = name): Promise<Manager> {
    return await this.managers.save(Manager.create(name, lastName === name ? `${name}ez` : lastName, null, mail, factoryId));
  }
}
