import { UpdateManager } from './update-manager.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { ManagerNotFound } from '../../domain/errors/manager-not-found.error';
import { FactoryInactive } from '../../domain/errors/factory-inactive.error';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { ManagerValidationError } from '../../domain/errors/manager-validation.error';
import { ManagerAlreadyExists } from '../../domain/errors/manager-already-exists.error';

describe('UpdateManager', () => {
  let world: CustomersWorld;
  let useCase: UpdateManager;
  let factoryId: number;
  let managerId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new UpdateManager(world.managers, world.factories);
    factoryId = (await world.factory()).getId() as number;
    managerId = (await world.manager(factoryId)).getId() as number;
  });

  it('modifica solo los datos enviados', async () => {
    const manager = await useCase.execute(factoryId, managerId, { phone: '351-5550001' });

    expect(manager.getPhone()).toBe('3515550001');
    expect(manager.getName()).toBe('Laura');
    expect(manager.getMail()).toBe('laura@edasa.com');
  });

  it('rechaza un encargado inexistente', async () => {
    await expect(useCase.execute(factoryId, 99, { phone: '1' })).rejects.toThrow(ManagerNotFound);
  });

  it('rechaza modificar a un encargado de una fábrica dada de baja', async () => {
    const factory = (await world.factories.findById(factoryId))!;
    factory.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(factory);

    await expect(useCase.execute(factoryId, managerId, { phone: '1' })).rejects.toThrow(FactoryInactive);
  });

  it('rechaza un pedido sin datos', async () => {
    await expect(useCase.execute(factoryId, managerId, {})).rejects.toThrow(FactoryValidationError);
  });

  it('rechaza el mail de otro encargado activo, pero no el propio', async () => {
    await world.manager(factoryId, 'otro@edasa.com', 'Pedro');

    await expect(useCase.execute(factoryId, managerId, { mail: 'otro@edasa.com' })).rejects.toThrow(
      ManagerAlreadyExists,
    );
    await expect(useCase.execute(factoryId, managerId, { mail: 'laura@edasa.com' })).resolves.toBeDefined();
  });

  it('rechaza un mail mal formado como dato inválido, no como error interno', async () => {
    await expect(useCase.execute(factoryId, managerId, { mail: 'no-es-un-mail' })).rejects.toThrow(
      ManagerValidationError,
    );
  });
});
