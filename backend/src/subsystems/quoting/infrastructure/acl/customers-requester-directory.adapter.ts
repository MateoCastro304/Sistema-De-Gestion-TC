import { Injectable } from '@nestjs/common';
import { FindMatchingManagers } from '../../../customers/core/application/use-cases/find-matching-managers.use-case';
import { FindRequester } from '../../../customers/core/application/use-cases/find-requester.use-case';
import { RequesterDirectory, RequesterKey, RequesterProfile } from '../../core/domain/ports/requester-directory.port';

/** Los datos del cliente salen de `customers`, con los nombres que usa `quoting`. */
@Injectable()
export class CustomersRequesterDirectoryAdapter extends RequesterDirectory {
  constructor(
    private readonly findRequester: FindRequester,
    private readonly findMatchingManagers: FindMatchingManagers,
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
}
