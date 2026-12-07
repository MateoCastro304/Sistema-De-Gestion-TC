import { Injectable } from '@nestjs/common';
import { FactoryRepository, FactoryListParams, FactoryListResult } from '../../../core/domain/ports/factory.repository';
import { Factory } from '../../../core/domain/entities/factory';
import { TextKey } from '../../../../../shared/domain/text-key';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class FactoryInMemoryRepository implements FactoryRepository {
  private readonly factories: Map<number, Factory> = new Map();
  private autoIncrementId = 1;

  async save(factory: Factory): Promise<Factory> {
    const generatedId = this.autoIncrementId++;
    const saved = Factory.reconstruct({
      id: generatedId,
      code: factory.getCode(),
      cuit: factory.getCuit(),
      name: factory.getName(),
      address: factory.getAddress(),
      paymentTerms: factory.getPaymentTerms(),
      categoryId: factory.getCategoryId(),
      active: factory.isActive(),
      deactivation: factory.getDeactivation(),
      createdAt: factory.getCreatedAt(),
      updatedAt: factory.getUpdatedAt(),
    });
    this.factories.set(generatedId, saved);
    return saved;
  }

  async findById(id: number): Promise<Factory | null> {
    return this.factories.get(id) ?? null;
  }

  async findByCuit(cuit: string): Promise<Factory | null> {
    return Array.from(this.factories.values()).find((factory) => factory.getCuit() === cuit) ?? null;
  }

  async findAll(): Promise<Factory[]> {
    return Array.from(this.factories.values());
  }

  async update(factory: Factory): Promise<void> {
    const id = factory.getId();
    if (id === null || !this.factories.has(id)) {
      throw new Error(`Factory ${id} not found`);
    }
    this.factories.set(id, factory);
  }

  async existsByCode(code: string, excludeId?: number): Promise<boolean> {
    return Array.from(this.factories.values()).some(
      (factory) => factory.getCode() === code.toUpperCase() && factory.getId() !== excludeId,
    );
  }

  async existsByCuit(cuit: string, excludeId?: number): Promise<boolean> {
    return Array.from(this.factories.values()).some(
      (factory) => factory.getCuit() === cuit && factory.getId() !== excludeId,
    );
  }

  async existsByName(name: string, excludeId?: number): Promise<boolean> {
    const key = TextKey.create(name);
    return Array.from(this.factories.values()).some(
      (factory) =>
        factory.isActive() && TextKey.create(factory.getName()).equals(key) && factory.getId() !== excludeId,
    );
  }

  async list(params: FactoryListParams): Promise<FactoryListResult> {
    const { page, limit, categoryId, search, includeInactive } = params;
    let items = Array.from(this.factories.values());

    if (!includeInactive) items = items.filter((factory) => factory.isActive());
    if (categoryId !== undefined) items = items.filter((factory) => factory.getCategoryId() === categoryId);
    if (search) {
      const needle = TextKey.create(search).getValue();
      const digits = search.replace(/\D/g, '');
      items = items.filter(
        (factory) =>
          TextKey.create(factory.getName()).getValue().includes(needle) ||
          factory.getCode().toLowerCase().includes(needle) ||
          (digits !== '' && (factory.getCuit() ?? '').includes(digits)),
      );
    }

    items.sort((a, b) => TextKey.create(a.getName()).getValue().localeCompare(TextKey.create(b.getName()).getValue()));
    const start = (page - 1) * limit;
    return { items: items.slice(start, start + limit), total: items.length };
  }
}
