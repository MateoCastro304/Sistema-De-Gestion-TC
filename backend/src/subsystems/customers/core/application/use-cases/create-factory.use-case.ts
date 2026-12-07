import { Injectable } from '@nestjs/common';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { CategoriesRepository } from '../../domain/ports/categories.repository';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { Factory } from '../../domain/entities/factory';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { FactoryCodeTaken } from '../../domain/errors/factory-code-taken.error';
import { FactoryCuitTaken } from '../../domain/errors/factory-cuit-taken.error';
import { FactoryNameTaken } from '../../domain/errors/factory-name-taken.error';
import { FactoryWithManagerCount } from './factory-with-manager-count';

export type CreateFactoryInput = {
  legalName: string;
  code: string;
  cuit?: string | null;
  address?: string | null;
  paymentTerms?: string | null;
  categoryId: number;
};

export type CreateFactoryResult = FactoryWithManagerCount & {
  /** `true` si el CUIT era el de una fábrica dada de baja y se la reactivó en lugar de crear otra. */
  reactivated: boolean;
};

@Injectable()
export class CreateFactory {
  constructor(
    private readonly factoryRepository: FactoryRepository,
    private readonly managerRepository: ManagerRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly transactionManager: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: CreateFactoryInput): Promise<CreateFactoryResult> {
    const now = this.clock.now();
    const candidate = Factory.create({
      code: input.code,
      cuit: input.cuit ?? null,
      name: input.legalName,
      address: input.address ?? null,
      paymentTerms: input.paymentTerms ?? null,
      categoryId: input.categoryId,
      now,
    });

    const category = await this.categoriesRepository.findById(input.categoryId);
    if (!category || !category.getActive()) {
      throw new FactoryValidationError('categoryId', 'Elegí un rubro activo');
    }

    const cuit = candidate.getCuit();
    const sameCuit = cuit === null ? null : await this.factoryRepository.findByCuit(cuit);
    if (sameCuit && cuit !== null) {
      if (sameCuit.isActive()) {
        throw new FactoryCuitTaken(cuit);
      }
      return await this.reactivate(sameCuit, input, candidate.getName(), now);
    }

    if (await this.factoryRepository.existsByCode(candidate.getCode())) {
      throw new FactoryCodeTaken();
    }
    if (await this.factoryRepository.existsByName(candidate.getName())) {
      throw new FactoryNameTaken();
    }

    const saved = await this.factoryRepository.save(candidate);
    return { factory: saved, activeManagerCount: 0, reactivated: false };
  }

  /** Reactiva la fábrica dada de baja y, en la misma transacción, a los encargados que se dieron de baja con ella. */
  private async reactivate(
    factory: Factory,
    input: CreateFactoryInput,
    name: string,
    now: Date,
  ): Promise<CreateFactoryResult> {
    const factoryId = factory.getId() as number;
    if (await this.factoryRepository.existsByName(name, factoryId)) {
      throw new FactoryNameTaken();
    }

    const deactivation = factory.getDeactivation();
    factory.reactivate(
      {
        code: input.code,
        name: input.legalName,
        address: input.address ?? null,
        paymentTerms: input.paymentTerms ?? null,
        categoryId: input.categoryId,
      },
      now,
    );
    const managers = await this.managerRepository.findByFactory(factoryId);

    await this.transactionManager.runInTransaction(async () => {
      await this.factoryRepository.update(factory);
      for (const manager of managers) {
        if (deactivation && manager.reactivateWithFactory(deactivation, now)) {
          await this.managerRepository.update(manager);
        }
      }
    });

    const counts = await this.managerRepository.countActiveByFactories([factoryId]);
    return { factory, activeManagerCount: counts.get(factoryId) ?? 0, reactivated: true };
  }
}
