import { Injectable } from '@nestjs/common';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { CategoriesRepository } from '../../domain/ports/categories.repository';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { FactoryChanges } from '../../domain/entities/factory';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { FactoryCuitTaken } from '../../domain/errors/factory-cuit-taken.error';
import { FactoryNameTaken } from '../../domain/errors/factory-name-taken.error';
import { FactoryWithManagerCount } from './factory-with-manager-count';

export type UpdateFactoryInput = {
  legalName?: string;
  cuit?: string | null;
  address?: string | null;
  paymentTerms?: string | null;
  categoryId?: number;
};

@Injectable()
export class UpdateFactory {
  constructor(
    private readonly factoryRepository: FactoryRepository,
    private readonly managerRepository: ManagerRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly clock: ClockPort,
  ) {}

  /** Orden de los chequeos: la fábrica existe, está activa, el cuerpo es válido y no choca con otra. */
  async execute(id: number, input: UpdateFactoryInput): Promise<FactoryWithManagerCount> {
    const factory = await this.factoryRepository.findById(id);
    if (!factory) {
      throw new FactoryNotFound(id);
    }
    factory.assertActive();

    const changes: FactoryChanges = {
      name: input.legalName,
      cuit: input.cuit,
      address: input.address,
      paymentTerms: input.paymentTerms,
      categoryId: input.categoryId,
    };
    if (Object.values(changes).every((value) => value === undefined)) {
      throw new FactoryValidationError('body', 'Indicá al menos un dato para modificar');
    }

    if (input.categoryId !== undefined) {
      const category = await this.categoriesRepository.findById(input.categoryId);
      if (!category || !category.getActive()) {
        throw new FactoryValidationError('categoryId', 'Elegí un rubro activo');
      }
    }

    factory.modify(changes, this.clock.now());

    if (input.legalName !== undefined && (await this.factoryRepository.existsByName(factory.getName(), id))) {
      throw new FactoryNameTaken();
    }
    const cuit = factory.getCuit();
    if (input.cuit !== undefined && cuit !== null && (await this.factoryRepository.existsByCuit(cuit, id))) {
      throw new FactoryCuitTaken(cuit);
    }

    await this.factoryRepository.update(factory);

    const counts = await this.managerRepository.countActiveByFactories([id]);
    return { factory, activeManagerCount: counts.get(id) ?? 0 };
  }
}
