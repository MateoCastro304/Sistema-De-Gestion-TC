import { CreateManager } from './create-manager.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryInactive } from '../../domain/errors/factory-inactive.error';
import { ManagerAlreadyExists } from '../../domain/errors/manager-already-exists.error';
import { DomainValidationError } from '../../../../../shared/domain/errors/domain-validation.error';

describe('CreateManager', () => {
  let world: CustomersWorld;
  let useCase: CreateManager;
  let factoryId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new CreateManager(world.managers, world.factories);
    factoryId = (await world.factory()).getId() as number;
  });

  it('crea un encargado activo de la fábrica', async () => {
    const manager = await useCase.execute(factoryId, { firstName: 'Laura', mail: 'laura@edasa.com' });

    expect(manager.getId()).not.toBeNull();
    expect(manager.isActive()).toBe(true);
    expect(manager.getFactoryId()).toBe(factoryId);
  });

  it('rechaza una fábrica inexistente', async () => {
    await expect(useCase.execute(99, { firstName: 'Laura', mail: 'l@x.com' })).rejects.toThrow(FactoryNotFound);
  });

  it('rechaza una fábrica dada de baja', async () => {
    const factory = (await world.factories.findById(factoryId))!;
    factory.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(factory);

    await expect(useCase.execute(factoryId, { firstName: 'Laura', mail: 'l@x.com' })).rejects.toThrow(FactoryInactive);
  });

  it('rechaza un encargado sin mail ni teléfono', async () => {
    await expect(useCase.execute(factoryId, { firstName: 'Laura' })).rejects.toThrow(DomainValidationError);
  });

  it('rechaza el mail de otro encargado activo de la fábrica', async () => {
    await world.manager(factoryId, 'laura@edasa.com');

    await expect(useCase.execute(factoryId, { firstName: 'Ana', mail: 'LAURA@edasa.com' })).rejects.toThrow(
      ManagerAlreadyExists,
    );
  });

  it('permite reusar el mail de un encargado dado de baja', async () => {
    const baja = await world.manager(factoryId, 'laura@edasa.com');
    baja.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.managers.update(baja);

    await expect(useCase.execute(factoryId, { firstName: 'Ana', mail: 'laura@edasa.com' })).resolves.toBeDefined();
  });
});
