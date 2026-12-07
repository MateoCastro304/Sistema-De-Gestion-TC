import { Injectable } from '@nestjs/common';
import { CategoriesRepository } from '../../domain/ports/categories.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { ManagerRepository } from '../../domain/ports/manager.repository';

export type FindRequesterInput = {
  factoryId: number;
  managerId: number;
};

/**
 * Datos vigentes de una fábrica y de uno de sus encargados, para otros
 * subsistemas. La fábrica todavía no tiene código: lo agrega el fix de fábricas
 * (DOC-23 en `docs/seguimiento/inconsistencias-documentales.md`).
 */
export type RequesterData = {
  factory: {
    id: number;
    name: string;
    cuit: string;
    categoryName: string;
    payMethod: string | null;
    active: boolean;
  };
  /** `null` si la fábrica no tiene un encargado con ese identificador. */
  manager: {
    id: number;
    name: string;
    lastName: string | null;
    mail: string | null;
    phone: string | null;
    active: boolean;
  } | null;
};

@Injectable()
export class FindRequester {
  constructor(
    private readonly factories: FactoryRepository,
    private readonly managers: ManagerRepository,
    private readonly categories: CategoriesRepository,
  ) {}

  /** `null` si la fábrica no existe. Incluye las dadas de baja. */
  async execute(input: FindRequesterInput): Promise<RequesterData | null> {
    const factory = await this.factories.findById(input.factoryId);
    if (!factory) {
      return null;
    }

    const [category, manager] = await Promise.all([
      this.categories.findById(factory.getCategoryId()),
      this.managers.findById(input.factoryId, input.managerId),
    ]);
    // La clave foránea lo impide: si pasa, es un dato roto.
    if (!category) {
      throw new Error(`La fábrica ${input.factoryId} referencia un rubro que no existe`);
    }

    return {
      factory: {
        id: factory.getId()!,
        name: factory.getName(),
        cuit: factory.getCuit(),
        categoryName: category.getName(),
        payMethod: factory.getPaymentDescription(),
        active: factory.isActive(),
      },
      manager: manager && {
        id: manager.getId()!,
        name: manager.getName(),
        lastName: manager.getLastName(),
        mail: manager.getMail(),
        phone: manager.getPhone(),
        active: manager.isActive(),
      },
    };
  }
}
