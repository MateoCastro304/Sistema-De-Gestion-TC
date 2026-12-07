import { Injectable } from '@nestjs/common';
import { Manager } from '../../domain/entities/manager';
import { Factory } from '../../domain/entities/factory';
import { ManagerRepository, ManagerListParams } from '../../domain/ports/manager.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';

export type ManagerWithFactory = {
  manager: Manager;
  /** Su fábrica, para el resumen `factory` del listado. */
  factory: Factory;
};

export type ListManagersResult = {
  items: ManagerWithFactory[];
  total: number;
};

@Injectable()
export class ListManagers {
  constructor(
    private readonly managersRepository: ManagerRepository,
    private readonly factoryRepository: FactoryRepository,
  ) {}

  async execute(params: ManagerListParams): Promise<ListManagersResult> {
    const { items, total } = await this.managersRepository.list(params);

    const factories = new Map<number, Factory>();
    for (const manager of items) {
      const factoryId = manager.getFactoryId();
      if (!factories.has(factoryId)) {
        const factory = await this.factoryRepository.findById(factoryId);
        if (factory) factories.set(factoryId, factory);
      }
    }

    return {
      items: items.flatMap((manager) => {
        const factory = factories.get(manager.getFactoryId());
        return factory ? [{ manager, factory }] : [];
      }),
      total,
    };
  }
}
