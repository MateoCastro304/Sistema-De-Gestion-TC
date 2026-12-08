import { FactoryInMemoryRepository } from '../../../infrastructure/persistence/in-memory/factory.repository';
import { ManagerInMemoryRepository } from '../../../infrastructure/persistence/in-memory/managers.repository';
import { Factory } from '../../domain/entities/factory';
import { Manager } from '../../domain/entities/manager';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';
import { FindMatchingManagers } from './find-matching-managers.use-case';

const NOW = new Date('2026-11-20T12:00:00.000Z');

describe('FindMatchingManagers', () => {
  let managers: ManagerInMemoryRepository;
  let useCase: FindMatchingManagers;
  let metalurgica: number;
  let agro: number;

  beforeEach(async () => {
    const factories = new FactoryInMemoryRepository();
    managers = new ManagerInMemoryRepository(factories);
    useCase = new FindMatchingManagers(managers);

    const addFactory = async (code: string, name: string) =>
      (
        await factories.save(
          Factory.create({
            code,
            cuit: null,
            name,
            address: null,
            paymentTerms: null,
            categoryId: 1,
            now: NOW,
          }),
        )
      ).getId()!;
    metalurgica = await addFactory('MET', 'Metalúrgica del Sur');
    agro = await addFactory('AGR', 'Agro Norte');

    await managers.save(Manager.create('Raúl', 'Núñez', null, 'rnunez@met.com', metalurgica));
    await managers.save(Manager.create('Laura', null, null, 'laura@agro.com', agro));
  });

  it.each(['raul', 'NUÑEZ', 'Raúl Núñez', 'metalurgica'])(
    'encuentra por nombre, apellido o fábrica sin distinguir mayúsculas ni acentos: %s',
    async (search) => {
      await expect(useCase.execute({ search })).resolves.toEqual([{ factoryId: metalurgica, managerId: 1 }]);
    },
  );

  it('no busca en el mail', async () => {
    await expect(useCase.execute({ search: '@met.com' })).resolves.toEqual([]);
  });

  it('incluye a los encargados dados de baja', async () => {
    const manager = (await managers.findById(agro, 1))!;
    manager.deactivate(Deactivation.create({ at: NOW, userId: 1 }));

    await expect(useCase.execute({ search: 'laura' })).resolves.toEqual([{ factoryId: agro, managerId: 1 }]);
  });

  it.each(['', '   ', 'nadie'])('no devuelve ninguno para %j', async (search) => {
    await expect(useCase.execute({ search })).resolves.toEqual([]);
  });
});
