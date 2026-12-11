import { DeactivateManager } from './deactivate-manager.use-case';
import { CustomersWorld, T0 } from '../../../infrastructure/persistence/in-memory/customers-world';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';
import { ManagerInactive } from '../../domain/errors/manager-inactive.error';

describe('DeactivateManager', () => {
  let world: CustomersWorld;
  let useCase: DeactivateManager;
  let factoryId: number;
  let managerId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new DeactivateManager(world.managers, world.clock);
    factoryId = (await world.factory()).getId() as number;
    managerId = (await world.manager(factoryId)).getId() as number;
  });

  it('da de baja al encargado con fecha, motivo y responsable', async () => {
    await useCase.execute(factoryId, managerId, { reason: 'Renunció', userId: 5 });

    const manager = (await world.managers.findById(factoryId, managerId))!;
    expect(manager.isActive()).toBe(false);
    expect(manager.getDeactivation()!.getAt()).toEqual(T0);
    expect(manager.getDeactivation()!.getReason()).toBe('Renunció');
    expect(manager.getDeactivation()!.getUserId()).toBe(5);
  });

  it('rechaza un encargado inexistente o de otra fábrica', async () => {
    await expect(useCase.execute(factoryId, 99, { userId: 1 })).rejects.toThrow(ManagerNotFound);
    await expect(useCase.execute(99, managerId, { userId: 1 })).rejects.toThrow(ManagerNotFound);
  });

  it('rechaza uno que ya está dado de baja', async () => {
    await useCase.execute(factoryId, managerId, { userId: 1 });

    await expect(useCase.execute(factoryId, managerId, { userId: 1 })).rejects.toThrow(ManagerInactive);
  });
});
