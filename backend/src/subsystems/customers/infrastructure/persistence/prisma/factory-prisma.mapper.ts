import { Factory as FactoryRow } from '../../../../../generated/prisma/client';
import { Factory } from '../../../core/domain/entities/factory';
import { Deactivation } from '../../../core/domain/value-objects/deactivation.vo';

export class FactoryPrismaMapper {
  static toDomain(row: FactoryRow): Factory {
    return Factory.reconstruct({
      id: row.id,
      code: row.code,
      cuit: row.cuit,
      name: row.name,
      address: row.address,
      paymentTerms: row.paymentTerms,
      categoryId: row.categoryId,
      active: row.isActive,
      deactivation:
        row.deactivatedAt && row.deactivatedByUserId !== null
          ? Deactivation.reconstruct({
              at: row.deactivatedAt,
              reason: row.deactivationReason,
              userId: row.deactivatedByUserId,
            })
          : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  /** Las columnas que se escriben al crear o modificar (el código no cambia después de crearse). */
  static toColumns(factory: Factory) {
    const deactivation = factory.getDeactivation();
    return {
      name: factory.getName(),
      cuit: factory.getCuit(),
      address: factory.getAddress(),
      paymentTerms: factory.getPaymentTerms(),
      categoryId: factory.getCategoryId(),
      isActive: factory.isActive(),
      deactivatedAt: deactivation?.getAt() ?? null,
      deactivationReason: deactivation?.getReason() ?? null,
      deactivatedByUserId: deactivation?.getUserId() ?? null,
    };
  }
}
