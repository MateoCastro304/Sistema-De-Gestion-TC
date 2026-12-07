import { UpdateFactory } from './update-factory.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { FactoryInactive } from '../../domain/errors/factory-inactive.error';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { FactoryCuitTaken } from '../../domain/errors/factory-cuit-taken.error';
import { FactoryNameTaken } from '../../domain/errors/factory-name-taken.error';

describe('UpdateFactory', () => {
  let world: CustomersWorld;
  let useCase: UpdateFactory;
  let id: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new UpdateFactory(world.factories, world.managers, world.categories, world.clock);
    id = (await world.factory()).getId() as number;
  });

  it('modifica solo los datos enviados y no toca el código', async () => {
    const { factory } = await useCase.execute(id, { legalName: 'EDASA SA', paymentTerms: '30 días' });

    expect(factory.getName()).toBe('EDASA SA');
    expect(factory.getPaymentTerms()).toBe('30 días');
    expect(factory.getCode()).toBe('EDA');
  });

  it('permite quitar el CUIT enviando null', async () => {
    const { factory } = await useCase.execute(id, { cuit: null });

    expect(factory.getCuit()).toBeNull();
  });

  it('acepta que la fábrica conserve su propio nombre', async () => {
    await expect(useCase.execute(id, { legalName: 'edasa' })).resolves.toBeDefined();
  });

  it('rechaza una fábrica inexistente antes que cualquier otra validación', async () => {
    await expect(useCase.execute(99, {})).rejects.toThrow(FactoryNotFound);
  });

  it('rechaza una fábrica dada de baja antes de validar el cuerpo', async () => {
    const factory = (await world.factories.findById(id))!;
    factory.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(factory);

    await expect(useCase.execute(id, {})).rejects.toThrow(FactoryInactive);
  });

  it('rechaza un pedido sin datos', async () => {
    await expect(useCase.execute(id, {})).rejects.toThrow(FactoryValidationError);
  });

  it('rechaza un rubro dado de baja o inexistente', async () => {
    await expect(useCase.execute(id, { categoryId: 999 })).rejects.toThrow(FactoryValidationError);
  });

  it('rechaza el CUIT de otra fábrica, aunque esté dada de baja', async () => {
    const other = await world.factory({ code: 'OTR', cuit: '20-12345678-6', name: 'Otra' });
    other.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(other);

    await expect(useCase.execute(id, { cuit: '20-12345678-6' })).rejects.toThrow(FactoryCuitTaken);
  });

  it('rechaza el nombre de otra fábrica activa', async () => {
    await world.factory({ code: 'OTR', cuit: null, name: 'Otra' });

    await expect(useCase.execute(id, { legalName: 'OTRA' })).rejects.toThrow(FactoryNameTaken);
  });

  it('informa los encargados activos', async () => {
    await world.manager(id);

    const result = await useCase.execute(id, { address: 'Calle 1' });

    expect(result.activeManagerCount).toBe(1);
  });
});
