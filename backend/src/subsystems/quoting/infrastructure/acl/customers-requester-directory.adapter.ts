import { Injectable } from '@nestjs/common';
import { FindMatchingManagers } from '../../../customers/core/application/use-cases/find-matching-managers.use-case';
import { FindRequester } from '../../../customers/core/application/use-cases/find-requester.use-case';
import { GetFactoryById } from '../../../customers/core/application/use-cases/get-factory-by-id.use-case';
import { GetManagerById } from '../../../customers/core/application/use-cases/get-manager-by-id.use-case';
import {
  FactoryRef,
  ManagerRef,
  RequesterDirectory,
  RequesterKey,
  RequesterProfile,
} from '../../core/domain/ports/requester-directory.port';

/** Los datos del cliente salen de `customers`, con los nombres que usa `quoting`. */
@Injectable()
export class CustomersRequesterDirectoryAdapter extends RequesterDirectory {
  constructor(
    private readonly findRequester: FindRequester,
    private readonly findMatchingManagers: FindMatchingManagers,
    private readonly getManagerById: GetManagerById,
    private readonly getFactoryById: GetFactoryById,
  ) {
    super();
  }

  async find(factoryId: number, managerId: number): Promise<RequesterProfile | null> {
    const requester = await this.findRequester.execute({ factoryId, managerId });
    if (!requester) {
      return null;
    }

    const { factory, manager } = requester;
    return {
      factory: {
        id: factory.id,
        legalName: factory.name,
        code: factory.code,
        cuit: factory.cuit,
        categoryName: factory.categoryName,
        paymentTerms: factory.paymentTerms,
        active: factory.active,
      },
      manager: manager && {
        id: manager.id,
        firstName: manager.name,
        lastName: manager.lastName,
        mail: manager.mail,
        phone: manager.phone,
        active: manager.active,
      },
    };
  }

  findMatching(search: string): Promise<RequesterKey[]> {
    return this.findMatchingManagers.execute({ search });
  }

  async manager(factoryId: number, managerId: number): Promise<ManagerRef> {
    const manager = await this.getManagerById.execute(factoryId, managerId);
    return { factoryId, id: managerId, firstName: manager.getName(), lastName: manager.getLastName() };
  }

  async factory(factoryId: number): Promise<FactoryRef> {
    const { factory } = await this.getFactoryById.execute(factoryId);
    return {
      id: factoryId,
      legalName: factory.getName(),
      code: factory.getCode(),
      paymentTerms: factory.getPaymentTerms(),
    };
  }
}
