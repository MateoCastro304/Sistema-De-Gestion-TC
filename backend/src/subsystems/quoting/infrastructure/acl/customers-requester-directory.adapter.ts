import { Injectable } from '@nestjs/common';
import { GetFactoryById } from '../../../customers/core/application/use-cases/get-factory-by-id.use-case';
import { GetManagerById } from '../../../customers/core/application/use-cases/get-manager-by-id.use-case';
import { FactoryRef, ManagerRef, RequesterDirectory } from '../../core/domain/ports/requester-directory.port';

/** El encargado y la fábrica son de `customers`: este adaptador llama a sus casos de uso. */
@Injectable()
export class CustomersRequesterDirectoryAdapter extends RequesterDirectory {
  constructor(
    private readonly getManagerById: GetManagerById,
    private readonly getFactoryById: GetFactoryById,
  ) {
    super();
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
