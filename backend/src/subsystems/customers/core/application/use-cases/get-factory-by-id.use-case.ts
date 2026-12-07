import { Injectable } from '@nestjs/common';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryWithManagerCount } from './factory-with-manager-count';

@Injectable()
export class GetFactoryById {
  constructor(
    private readonly factoryRepository: FactoryRepository,
    private readonly managerRepository: ManagerRepository,
  ) {}

  /** Devuelve la fábrica también si está dada de baja. */
  async execute(id: number): Promise<FactoryWithManagerCount> {
    const factory = await this.factoryRepository.findById(id);
    if (!factory) {
      throw new FactoryNotFound(id);
    }
    const counts = await this.managerRepository.countActiveByFactories([id]);
    return { factory, activeManagerCount: counts.get(id) ?? 0 };
  }
}
