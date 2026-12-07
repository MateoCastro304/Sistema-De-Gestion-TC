import { Manager } from '../../../core/domain/entities/manager';
import { ManagerWithFactory } from '../../../core/application/use-cases/list-managers.use-case';

export type ManagerResponse = {
  id: string;
  factoryId: string;
  firstName: string;
  lastName: string;
  mail: string | null;
  phone: string | null;
  isActive: boolean;
};

export type ManagerWithFactoryResponse = ManagerResponse & {
  factory: { id: string; legalName: string; code: string; active: boolean };
};

export class ManagerMapper {
  static toResponse(manager: Manager): ManagerResponse {
    return {
      id: String(manager.getId()),
      factoryId: String(manager.getFactoryId()),
      firstName: manager.getName(),
      lastName: manager.getLastName() ?? '',
      mail: manager.getMail(),
      phone: manager.getPhone(),
      isActive: manager.isActive(),
    };
  }

  static toResponseWithFactory({ manager, factory }: ManagerWithFactory): ManagerWithFactoryResponse {
    return {
      ...ManagerMapper.toResponse(manager),
      factory: {
        id: String(factory.getId()),
        legalName: factory.getName(),
        code: factory.getCode(),
        active: factory.isActive(),
      },
    };
  }
}
