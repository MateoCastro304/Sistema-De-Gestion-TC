import { CategoriesInMemoryRepository } from '../../../infrastructure/persistence/in-memory/categories-in-memory.repository';
import { FactoryInMemoryRepository } from '../../../infrastructure/persistence/in-memory/factory.repository';
import { ManagerInMemoryRepository } from '../../../infrastructure/persistence/in-memory/managers.repository';
import { Category } from '../../domain/entities/category';
import { Factory } from '../../domain/entities/factory';
import { Manager } from '../../domain/entities/manager';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FindRequester } from './find-requester.use-case';

const NOW = new Date('2026-11-20T12:00:00.000Z');

describe('FindRequester', () => {
  let factories: FactoryInMemoryRepository;
  let managers: ManagerInMemoryRepository;
  let useCase: FindRequester;
  let factoryId: number;
  let managerId: number;

  beforeEach(async () => {
    const categories = new CategoriesInMemoryRepository();
    factories = new FactoryInMemoryRepository();
    managers = new ManagerInMemoryRepository(factories);
    useCase = new FindRequester(factories, managers, categories);

    const category = await categories.save(Category.create('Autopartes'));
    const factory = await factories.save(
      Factory.create({
        code: 'EDA',
        cuit: '30712345671',
        name: 'EDASA',
        address: null,
        paymentTerms: 'Cheque a 60 días',
        categoryId: category.getId()!,
        now: NOW,
      }),
    );
    factoryId = factory.getId()!;
    const manager = await managers.save(Manager.create('Laura', 'Gómez', null, 'compras@edasa.com', factoryId));
    managerId = manager.getId()!;
  });

  it('devuelve la fábrica, con su código, rubro y condición de pago, y el encargado', async () => {
    await expect(useCase.execute({ factoryId, managerId })).resolves.toEqual({
      factory: {
        id: factoryId,
        code: 'EDA',
        name: 'EDASA',
        cuit: '30712345671',
        categoryName: 'Autopartes',
        paymentTerms: 'Cheque a 60 días',
        active: true,
      },
      manager: {
        id: managerId,
        name: 'Laura',
        lastName: 'Gómez',
        mail: 'compras@edasa.com',
        phone: null,
        active: true,
      },
    });
  });

  it('devuelve en null el CUIT y la condición de pago que la fábrica no tiene', async () => {
    const categoryId = (await factories.findById(factoryId))!.getCategoryId();
    const other = await factories.save(
      Factory.create({
        code: 'OXY',
        cuit: null,
        name: 'OxyCAM',
        address: null,
        paymentTerms: null,
        categoryId,
        now: NOW,
      }),
    );

    await expect(useCase.execute({ factoryId: other.getId()!, managerId })).resolves.toMatchObject({
      factory: { cuit: null, paymentTerms: null },
    });
  });

  it('devuelve null si la fábrica no existe', async () => {
    await expect(useCase.execute({ factoryId: 999, managerId })).resolves.toBeNull();
  });

  it('devuelve el encargado en null si no es de esa fábrica', async () => {
    await expect(useCase.execute({ factoryId, managerId: 999 })).resolves.toMatchObject({ manager: null });
  });

  it('incluye fábricas y encargados dados de baja', async () => {
    const factory = (await factories.findById(factoryId))!;
    const deactivation = Deactivation.create({ at: NOW, userId: 1 });
    factory.deactivate(deactivation);
    const manager = (await managers.findById(factoryId, managerId))!;
    manager.deactivate(deactivation);

    await expect(useCase.execute({ factoryId, managerId })).resolves.toMatchObject({
      factory: { active: false },
      manager: { active: false },
    });
  });
});
