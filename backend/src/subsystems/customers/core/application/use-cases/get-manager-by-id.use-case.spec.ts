import { GetManagerById } from './get-manager-by-id.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';

describe('GetManagerById', () => {
  it('devuelve al encargado y rechaza uno que no es de esa fábrica', async () => {
    const world = new CustomersWorld();
    const useCase = new GetManagerById(world.managers);
    const factoryId = (await world.factory()).getId() as number;
    const managerId = (await world.manager(factoryId)).getId() as number;

    await expect(useCase.execute(factoryId, managerId)).resolves.toMatchObject({});
    await expect(useCase.execute(factoryId + 1, managerId)).rejects.toThrow(ManagerNotFound);
  });
});
