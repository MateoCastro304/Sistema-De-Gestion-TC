import { CreateFactory, CreateFactoryInput } from './create-factory.use-case';
import { CustomersWorld, VALID_CUIT } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation, FACTORY_DEACTIVATED_REASON } from '../../domain/value-objects/deactivation.vo';
import { FactoryValidationError } from '../../domain/errors/factory-validation.error';
import { FactoryCodeTaken } from '../../domain/errors/factory-code-taken.error';
import { FactoryCuitTaken } from '../../domain/errors/factory-cuit-taken.error';
import { FactoryNameTaken } from '../../domain/errors/factory-name-taken.error';

describe('CreateFactory', () => {
  let world: CustomersWorld;
  let useCase: CreateFactory;
  let categoryId: number;
  let input: CreateFactoryInput;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new CreateFactory(world.factories, world.managers, world.categories, world.transactions, world.clock);
    categoryId = (await world.activeCategory()).getId() as number;
    input = { legalName: 'EDASA', code: 'eda', cuit: VALID_CUIT, categoryId };
  });

  it('crea la fábrica con el código en mayúsculas y sin encargados', async () => {
    const result = await useCase.execute(input);

    expect(result.reactivated).toBe(false);
    expect(result.factory.getCode()).toBe('EDA');
    expect(result.factory.getId()).not.toBeNull();
    expect(result.activeManagerCount).toBe(0);
  });

  it('crea una fábrica sin CUIT', async () => {
    const result = await useCase.execute({ ...input, cuit: null });

    expect(result.factory.getCuit()).toBeNull();
  });

  it('permite dos fábricas sin CUIT', async () => {
    await useCase.execute({ ...input, cuit: null });

    await expect(useCase.execute({ ...input, cuit: null, code: 'ZZZ', legalName: 'Otra' })).resolves.toBeDefined();
  });

  it.each([
    ['rubro inexistente', 999],
    ['rubro dado de baja', -1],
  ])('rechaza %s', async (_caso, id) => {
    if (id === -1) {
      const category = await world.categories.findById(categoryId);
      category!.deactivate();
      await world.categories.save(category!);
    }
    const target = id === -1 ? categoryId : id;

    await expect(useCase.execute({ ...input, categoryId: target })).rejects.toThrow(FactoryValidationError);
  });

  it('rechaza un código ya usado', async () => {
    await useCase.execute(input);

    await expect(useCase.execute({ ...input, cuit: null, legalName: 'Otra' })).rejects.toThrow(FactoryCodeTaken);
  });

  it('rechaza el CUIT de una fábrica activa', async () => {
    await useCase.execute(input);

    await expect(useCase.execute({ ...input, code: 'ZZZ', legalName: 'Otra' })).rejects.toThrow(FactoryCuitTaken);
  });

  it('rechaza un nombre ya usado por una fábrica activa, sin importar mayúsculas ni acentos', async () => {
    await useCase.execute({ ...input, legalName: 'Fábrica Ñ' });

    await expect(useCase.execute({ ...input, cuit: null, code: 'ZZZ', legalName: 'fabrica n' })).rejects.toThrow(
      FactoryNameTaken,
    );
  });

  it('no escribe nada si el pedido es rechazado', async () => {
    await expect(useCase.execute({ ...input, legalName: '' })).rejects.toThrow(FactoryValidationError);

    expect(await world.factories.findAll()).toHaveLength(0);
  });

  describe('reactivación por CUIT de una fábrica dada de baja', () => {
    const bajaAt = new Date('2026-11-01T10:00:00.000Z');

    async function givenDeactivatedFactory() {
      const factory = await world.factory({ code: 'EDA', cuit: VALID_CUIT, name: 'EDASA', categoryId });
      const id = factory.getId() as number;
      const cascaded = await world.manager(id, 'cascada@x.com');
      const manual = await world.manager(id, 'manual@x.com', 'Pedro');
      const deactivation = Deactivation.create({ at: bajaAt, userId: 1 });
      manual.deactivate(Deactivation.create({ at: new Date('2026-10-01T10:00:00.000Z'), reason: 'Se fue', userId: 1 }));
      cascaded.deactivateWithFactory(deactivation);
      factory.deactivate(deactivation);
      await world.factories.update(factory);
      await world.managers.update(cascaded);
      await world.managers.update(manual);
      return { id };
    }

    it('reactiva la fábrica con los datos nuevos y conserva el código', async () => {
      const { id } = await givenDeactivatedFactory();

      const result = await useCase.execute({ ...input, legalName: 'EDASA Nueva', address: 'Calle 1' });

      expect(result.reactivated).toBe(true);
      expect(result.factory.getId()).toBe(id);
      expect(result.factory.isActive()).toBe(true);
      expect(result.factory.getName()).toBe('EDASA Nueva');
      expect(result.factory.getPaymentTerms()).toBeNull();
      expect(await world.factories.findAll()).toHaveLength(1);
    });

    it('reactiva solo a los encargados dados de baja con la fábrica, en una transacción', async () => {
      const { id } = await givenDeactivatedFactory();

      const result = await useCase.execute(input);

      expect(result.activeManagerCount).toBe(1);
      const managers = await world.managers.findByFactory(id);
      expect(managers.filter((m) => m.isActive()).map((m) => m.getMail())).toEqual(['cascada@x.com']);
      expect(world.transactions.runs).toBe(1);
      expect(
        managers
          .find((m) => m.getMail() === 'manual@x.com')!
          .getDeactivation()!
          .getReason(),
      ).not.toBe(FACTORY_DEACTIVATED_REASON);
    });

    it('rechaza un código distinto al de la fábrica dada de baja', async () => {
      await givenDeactivatedFactory();

      await expect(useCase.execute({ ...input, code: 'XYZ' })).rejects.toThrow(FactoryCodeTaken);
      const [factory] = await world.factories.findAll();
      expect(factory.isActive()).toBe(false);
    });

    it('rechaza si otra fábrica activa ya usa el nombre', async () => {
      await givenDeactivatedFactory();
      await world.factory({ code: 'OTR', cuit: null, name: 'Nombre Ocupado', categoryId });

      await expect(useCase.execute({ ...input, legalName: 'nombre ocupado' })).rejects.toThrow(FactoryNameTaken);
    });
  });
});
