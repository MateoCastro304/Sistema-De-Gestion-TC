import { CategoriesInMemoryRepository } from '../../../infrastructure/persistence/in-memory/categories-in-memory.repository';
import { FactoryInMemoryRepository } from '../../../infrastructure/persistence/in-memory/factory.repository';
import { ManagerInMemoryRepository } from '../../../infrastructure/persistence/in-memory/managers.repository';
import { Category } from '../../domain/entities/category';
import { Factory } from '../../domain/entities/factory';
import { Manager } from '../../domain/entities/manager';
import { FindRequester } from './find-requester.use-case';

describe('FindRequester', () => {
  let factories: FactoryInMemoryRepository;
  let managers: ManagerInMemoryRepository;
  let useCase: FindRequester;
  let factoryId: number;
  let managerId: number;

  beforeEach(async () => {
    const categories = new CategoriesInMemoryRepository();
    factories = new FactoryInMemoryRepository();
    managers = new ManagerInMemoryRepository();
    useCase = new FindRequester(factories, managers, categories);

    const category = await categories.save(Category.create('Autopartes'));
    const factory = await factories.save(
      Factory.create('30712345671', 'EDASA', null, 'Cheque a 60 días', category.getId()!),
    );
    factoryId = factory.getId()!;
    const manager = await managers.save(Manager.create('Laura', 'Gómez', null, 'compras@edasa.com', factoryId));
    managerId = manager.getId()!;
  });

  it('devuelve la fábrica, con su rubro y su condición de pago, y el encargado', async () => {
    await expect(useCase.execute({ factoryId, managerId })).resolves.toEqual({
      factory: {
        id: factoryId,
        name: 'EDASA',
        cuit: '30712345671',
        categoryName: 'Autopartes',
        payMethod: 'Cheque a 60 días',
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

  it('devuelve null si la fábrica no existe', async () => {
    await expect(useCase.execute({ factoryId: 999, managerId })).resolves.toBeNull();
  });

  it('devuelve el encargado en null si no es de esa fábrica', async () => {
    await expect(useCase.execute({ factoryId, managerId: 999 })).resolves.toMatchObject({ manager: null });
  });

  it('incluye fábricas y encargados dados de baja', async () => {
    const factory = (await factories.findById(factoryId))!;
    factory.deactivate();
    const manager = (await managers.findById(factoryId, managerId))!;
    manager.deactivate();

    await expect(useCase.execute({ factoryId, managerId })).resolves.toMatchObject({
      factory: { active: false },
      manager: { active: false },
    });
  });
});
