import { GetFactoryById } from './get-factory-by-id.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';

describe('GetFactoryById', () => {
  let world: CustomersWorld;
  let useCase: GetFactoryById;

  beforeEach(() => {
    world = new CustomersWorld();
    useCase = new GetFactoryById(world.factories, world.managers);
  });

  it('devuelve la fábrica con la cantidad de encargados activos', async () => {
    const factory = await world.factory();
    const id = factory.getId() as number;
    await world.manager(id, 'a@x.com');
    const baja = await world.manager(id, 'b@x.com');
    baja.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.managers.update(baja);

    const result = await useCase.execute(id);

    expect(result.factory.getCode()).toBe('EDA');
    expect(result.activeManagerCount).toBe(1);
  });

  it('devuelve también una fábrica dada de baja', async () => {
    const factory = await world.factory();
    factory.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(factory);

    const result = await useCase.execute(factory.getId() as number);

    expect(result.factory.isActive()).toBe(false);
  });

  it('rechaza una fábrica inexistente con FACTORY_NOT_FOUND', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(FactoryNotFound);
  });
});
