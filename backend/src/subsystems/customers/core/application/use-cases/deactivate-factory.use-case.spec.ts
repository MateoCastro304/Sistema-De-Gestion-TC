import { DeactivateFactory } from './deactivate-factory.use-case';
import { CustomersWorld, T0 } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FACTORY_DEACTIVATED_REASON } from '../../domain/value-objects/deactivation.vo';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryInactive } from '../../domain/errors/factory-inactive.error';
import { FactoryHasActiveQuotations } from '../../domain/errors/factory-has-active-quotations.error';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';

describe('DeactivateFactory', () => {
  let world: CustomersWorld;
  let useCase: DeactivateFactory;
  let id: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new DeactivateFactory(world.factories, world.managers, world.quotations, world.transactions, world.clock);
    id = (await world.factory()).getId() as number;
  });

  it('da de baja la fábrica con fecha, motivo y responsable', async () => {
    await useCase.execute(id, { reason: ' Cerró ', userId: 7 });

    const factory = (await world.factories.findById(id))!;
    expect(factory.isActive()).toBe(false);
    expect(factory.getDeactivation()!.getAt()).toEqual(T0);
    expect(factory.getDeactivation()!.getReason()).toBe('Cerró');
    expect(factory.getDeactivation()!.getUserId()).toBe(7);
  });

  it('acepta una baja sin motivo', async () => {
    await useCase.execute(id, { userId: 7 });

    expect((await world.factories.findById(id))!.getDeactivation()!.getReason()).toBeNull();
  });

  it('da de baja a los encargados activos con el motivo fijo, en una transacción', async () => {
    const activo = await world.manager(id, 'a@x.com');
    const previo = await world.manager(id, 'b@x.com', 'Pedro');
    previo.deactivate(Deactivation.create({ at: new Date('2026-10-01T00:00:00Z'), reason: 'Renunció', userId: 1 }));
    await world.managers.update(previo);

    await useCase.execute(id, { reason: 'Cerró', userId: 7 });

    const cascaded = (await world.managers.findById(id, activo.getId() as number))!;
    expect(cascaded.isActive()).toBe(false);
    expect(cascaded.getDeactivation()!.getReason()).toBe(FACTORY_DEACTIVATED_REASON);
    const untouched = (await world.managers.findById(id, previo.getId() as number))!;
    expect(untouched.getDeactivation()!.getReason()).toBe('Renunció');
    expect(world.transactions.runs).toBe(1);
  });

  it('rechaza una fábrica inexistente', async () => {
    await expect(useCase.execute(99, { userId: 1 })).rejects.toThrow(FactoryNotFound);
  });

  it('rechaza una fábrica ya dada de baja', async () => {
    await useCase.execute(id, { userId: 1 });

    await expect(useCase.execute(id, { userId: 1 })).rejects.toThrow(FactoryInactive);
  });

  it('rechaza un motivo de más de 255 caracteres sin escribir nada', async () => {
    await expect(useCase.execute(id, { reason: 'x'.repeat(256), userId: 1 })).rejects.toThrow(FactoryValidationError);

    expect((await world.factories.findById(id))!.isActive()).toBe(true);
  });

  it('rechaza la baja si tiene cotizaciones en curso e informa cuáles', async () => {
    const manager = await world.manager(id);
    world.quotations.add(id, { id: 10, number: 'COT-0010' });

    const error = await useCase.execute(id, { userId: 1 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(FactoryHasActiveQuotations);
    expect((error as FactoryHasActiveQuotations).blockingQuotations).toEqual([{ id: 10, number: 'COT-0010' }]);
    expect((await world.factories.findById(id))!.isActive()).toBe(true);
    expect((await world.managers.findById(id, manager.getId() as number))!.isActive()).toBe(true);
  });
});
