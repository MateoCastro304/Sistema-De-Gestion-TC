import { Injectable } from '@nestjs/common';
import { FactoryRepository, FactoryListParams } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';
import { FactoryWithManagerCount } from './factory-with-manager-count';

export type ListFactoriesResult = {
  items: FactoryWithManagerCount[];
  total: number;
};

@Injectable()
export class ListFactories {
  constructor(
    private readonly factoryRepository: FactoryRepository,
    private readonly managerRepository: ManagerRepository,
  ) {}

  async execute(params: FactoryListParams): Promise<ListFactoriesResult> {
    const { items, total } = await this.factoryRepository.list(params);
    const counts = await this.managerRepository.countActiveByFactories(
      items.map((factory) => factory.getId() as number),
    );
    return {
      items: items.map((factory) => ({
        factory,
        activeManagerCount: counts.get(factory.getId() as number) ?? 0,
      })),
      total,
    };
  }
}
