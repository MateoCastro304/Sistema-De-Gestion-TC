import { Injectable } from '@nestjs/common';
import { Manager } from '../../../core/domain/entities/manager';
import {
  ManagerKey,
  ManagerListParams,
  ManagerListResult,
  ManagerRepository,
} from '../../../core/domain/ports/manager.repository';
import { FactoryRepository } from '../../../core/domain/ports/factory.repository';
import { TextKey } from '../../../../../shared/domain/text-key';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class ManagerInMemoryRepository implements ManagerRepository {
  private readonly managers: Map<string, Manager> = new Map();
  private readonly lastIdByFactory: Map<number, number> = new Map();

  // Solo para buscar por el nombre de la fábrica, como hace el join de la base.
  constructor(private readonly factoryRepository: FactoryRepository) {}

  private key(factoryId: number, id: number): string {
    return `${factoryId}:${id}`;
  }

  async save(manager: Manager): Promise<Manager> {
    const factoryId = manager.getFactoryId();
    const generatedId = (this.lastIdByFactory.get(factoryId) ?? 0) + 1;
    this.lastIdByFactory.set(factoryId, generatedId);

    const saved = Manager.reconstruct(
      generatedId,
      manager.getName(),
      manager.getLastName(),
      manager.getPhone(),
      manager.getMail(),
      factoryId,
      manager.isActive(),
      manager.getCreatedAt(),
      manager.getUpdatedAt(),
      manager.getDeactivation(),
    );
    this.managers.set(this.key(factoryId, generatedId), saved);
    return saved;
  }

  async findById(factoryId: number, id: number): Promise<Manager | null> {
    return this.managers.get(this.key(factoryId, id)) ?? null;
  }

  async findAll(): Promise<Manager[]> {
    return Array.from(this.managers.values());
  }

  async findByFactory(factoryId: number): Promise<Manager[]> {
    return Array.from(this.managers.values()).filter((manager) => manager.getFactoryId() === factoryId);
  }

  async countActiveByFactories(factoryIds: readonly number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(factoryIds.map((id) => [id, 0]));
    for (const manager of this.managers.values()) {
      if (manager.isActive() && counts.has(manager.getFactoryId())) {
        counts.set(manager.getFactoryId(), (counts.get(manager.getFactoryId()) ?? 0) + 1);
      }
    }
    return counts;
  }

  async update(manager: Manager): Promise<void> {
    const id = manager.getId();
    const factoryId = manager.getFactoryId();
    if (id === null || !this.managers.has(this.key(factoryId, id))) {
      throw new Error(`Manager ${id} not found in factory ${factoryId}`);
    }
    this.managers.set(this.key(factoryId, id), manager);
  }

  async existsByMail(mail: string, factoryId: number, excludeId?: number): Promise<boolean> {
    return Array.from(this.managers.values()).some(
      (manager) =>
        manager.isActive() &&
        manager.getFactoryId() === factoryId &&
        manager.getMail() === mail &&
        manager.getId() !== excludeId,
    );
  }

  async findKeysByName(search: string): Promise<ManagerKey[]> {
    const needle = TextKey.create(search).getValue();
    const keys: ManagerKey[] = [];
    for (const manager of this.managers.values()) {
      const factory = await this.factoryRepository.findById(manager.getFactoryId());
      const haystacks = [`${manager.getName()} ${manager.getLastName() ?? ''}`, factory?.getName() ?? ''];
      if (haystacks.some((text) => TextKey.create(text).getValue().includes(needle))) {
        keys.push({ factoryId: manager.getFactoryId(), managerId: manager.getId()! });
      }
    }
    return keys;
  }

  async list(params: ManagerListParams): Promise<ManagerListResult> {
    const { page, limit, factoryId, search, includeInactive } = params;
    let items = Array.from(this.managers.values());

    if (!includeInactive) items = items.filter((manager) => manager.isActive());
    if (factoryId !== undefined) items = items.filter((manager) => manager.getFactoryId() === factoryId);
    if (search) {
      const needle = TextKey.create(search).getValue();
      const matching: Manager[] = [];
      for (const manager of items) {
        const factory = await this.factoryRepository.findById(manager.getFactoryId());
        const haystacks = [
          manager.getName(),
          manager.getLastName() ?? '',
          manager.getMail() ?? '',
          factory?.getName() ?? '',
        ];
        if (haystacks.some((text) => TextKey.create(text).getValue().includes(needle))) matching.push(manager);
      }
      items = matching;
    }

    const sortKey = (m: Manager) => TextKey.create(`${m.getName()} ${m.getLastName() ?? ''}`).getValue();
    items.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    const start = (page - 1) * limit;
    return { items: items.slice(start, start + limit), total: items.length };
  }
}
