import { ClockPort } from '../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../shared/clock/system-clock';
import { InMemoryTransactionManager } from '../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { FactoryInMemoryRepository } from './factory.repository';
import { ManagerInMemoryRepository } from './managers.repository';
import { CategoriesInMemoryRepository } from './categories-in-memory.repository';
import { FactoryActiveQuotationsFake } from './factory-active-quotations.fake';
import { PartInMemoryRepository } from './part.repository';
import { Category } from '../../../core/domain/entities/category';
import { Factory } from '../../../core/domain/entities/factory';
import { Manager } from '../../../core/domain/entities/manager';
import { Part } from '../../../core/domain/entities/part.entity';
import { PartKey } from '../../../core/domain/value-objects/part-key.vo';

export const T0 = new Date('2026-12-01T10:00:00.000Z');
export const VALID_CUIT = '30-71234567-1';

export class FixedClock extends ClockPort {
  constructor(private current: Date = T0) {
    super();
  }
  now(): Date {
    return this.current;
  }
  dateOf(instant: Date): string {
    return new SystemClock().dateOf(instant);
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
  readonly parts = new PartInMemoryRepository();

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
    return await this.managers.save(
      Manager.create(name, lastName === name ? `${name}ez` : lastName, null, mail, factoryId),
    );
  }

  /** Una pieza ya registrada. Por defecto, con plano P-450 revisión B en la fábrica dada. */
  async part(
    factoryId: number,
    overrides: { drawingNumber?: string | null; revision?: string | null; variant?: string | null; name?: string } = {},
  ): Promise<Part> {
    const factory = (await this.factories.findById(factoryId))!;
    const withoutDrawing = overrides.drawingNumber === null;
    const sameDrawing = withoutDrawing
      ? []
      : await this.parts.findByDrawingKey(factoryId, PartKey.of(overrides.drawingNumber ?? 'P-450').getValue());
    return await this.parts.save(
      Part.register(
        {
          mode: withoutDrawing ? 'NEW_WITHOUT_DRAWING' : overrides.variant ? 'NEW_VARIANT' : 'NEW_REVISION',
          factoryId,
          factoryCode: factory.getCode(),
          drawingNumber: overrides.drawingNumber ?? 'P-450',
          revision: overrides.revision === undefined ? 'B' : overrides.revision,
          variant: overrides.variant ?? null,
          name: overrides.name ?? 'Brida ciega 4"',
          createdByUserId: 1,
          now: T0,
        },
        { sameDrawing, nextInternalSequence: await this.parts.nextInternalSequence(factoryId) },
      ),
    );
  }
}
