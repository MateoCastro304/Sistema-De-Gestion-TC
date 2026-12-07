import { CreateFactory } from './create-factory.use-case';
import { CreateCategory } from './create-category.use-case';
import { DeactivateCategory } from './deactivate-category.use-case';
import { CustomersWorld, VALID_CUIT } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';

describe('Factory <-> Category business rule', () => {
  let world: CustomersWorld;
  let createFactory: CreateFactory;
  let createCategory: CreateCategory;
  let deactivateCategory: DeactivateCategory;

  beforeEach(() => {
    world = new CustomersWorld();
    createCategory = new CreateCategory(world.categories);
    createFactory = new CreateFactory(
      world.factories,
      world.managers,
      world.categories,
      world.transactions,
      world.clock,
    );
    deactivateCategory = new DeactivateCategory(world.categories);
  });

  const input = (categoryId: number) => ({ legalName: 'Fabrica Test', code: 'FTE', cuit: VALID_CUIT, categoryId });

  it('crea una fábrica cuando el rubro existe y está activo', async () => {
    const category = await createCategory.execute({ name: 'Metalurgica' });

    const { factory } = await createFactory.execute(input(category.getId() as number));

    expect(factory.getCategoryId()).toBe(category.getId());
  });

  it('rechaza un rubro inexistente', async () => {
    await expect(createFactory.execute(input(999))).rejects.toThrow(FactoryValidationError);
  });

  it('rechaza un rubro dado de baja', async () => {
    const category = await createCategory.execute({ name: 'Metalurgica' });
    await deactivateCategory.execute(category.getId() as number);

    await expect(createFactory.execute(input(category.getId() as number))).rejects.toThrow(FactoryValidationError);
  });
});
