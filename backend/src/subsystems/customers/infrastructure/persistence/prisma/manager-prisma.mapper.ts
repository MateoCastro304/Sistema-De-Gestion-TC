import { Customer as ManagerRow } from '../../../../../generated/prisma/client';
import { Manager } from '../../../core/domain/entities/manager';
import { Deactivation } from '../../../core/domain/value-objects/deactivation.vo';

// La tabla Prisma se llama `customer` (model `Customer`): solo el concepto de dominio es Manager.
export class ManagerPrismaMapper {
  static toDomain(row: ManagerRow): Manager {
    return Manager.reconstruct(
      row.id,
      row.name,
      row.lastName,
      row.phone,
      row.mail,
      row.factoryId,
      row.isActive,
      row.createdAt,
      row.updatedAt,
      row.deactivatedAt && row.deactivatedByUserId !== null
        ? Deactivation.reconstruct({
            at: row.deactivatedAt,
            reason: row.deactivationReason,
            userId: row.deactivatedByUserId,
          })
        : null,
    );
  }

  static toColumns(manager: Manager) {
    const deactivation = manager.getDeactivation();
    return {
      name: manager.getName(),
      lastName: manager.getLastName(),
      phone: manager.getPhone(),
      mail: manager.getMail(),
      isActive: manager.isActive(),
      deactivatedAt: deactivation?.getAt() ?? null,
      deactivationReason: deactivation?.getReason() ?? null,
      deactivatedByUserId: deactivation?.getUserId() ?? null,
    };
  }
}
