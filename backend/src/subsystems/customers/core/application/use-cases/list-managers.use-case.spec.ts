import { ListManagers } from './list-managers.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';

describe('ListManagers', () => {
  let world: CustomersWorld;
  let useCase: ListManagers;
  let edaId: number;
  const base = { page: 1, limit: 20, includeInactive: false };

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new ListManagers(world.managers, world.factories);
    const categoryId = (await world.activeCategory()).getId() as number;
    edaId = (await world.factory({ code: 'EDA', name: 'EDASA', categoryId })).getId() as number;
    const zetId = (await world.factory({ code: 'ZET', name: 'Zeta', cuit: null, categoryId })).getId() as number;
    await world.manager(edaId, 'laura@edasa.com', 'Laura');
    const baja = await world.manager(edaId, 'pedro@edasa.com', 'Pedro');
    baja.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.managers.update(baja);
    await world.manager(zetId, 'ana@zeta.com', 'Ana');
  });

  it('por defecto lista solo activos, con el resumen de su fábrica, ordenados por nombre', async () => {
    const { items, total } = await useCase.execute(base);

    expect(items.map((i) => i.manager.getName())).toEqual(['Ana', 'Laura']);
    expect(items[1].factory.getCode()).toBe('EDA');
    expect(total).toBe(2);
  });

  it('con includeInactive suma a los dados de baja', async () => {
    const { total } = await useCase.execute({ ...base, includeInactive: true });

    expect(total).toBe(3);
  });

  it('filtra por fábrica y un factoryId inexistente da una lista vacía', async () => {
    expect((await useCase.execute({ ...base, factoryId: edaId })).total).toBe(1);
    expect((await useCase.execute({ ...base, factoryId: 99 })).items).toEqual([]);
  });

  it.each([
    ['nombre de la fábrica sin acentos ni mayúsculas', 'zeTA'],
    ['apellido', 'LAURAEZ'],
    ['mail', 'laura@'],
  ])('busca por %s', async (_caso, search) => {
    const { items } = await useCase.execute({ ...base, search });

    expect(items).toHaveLength(1);
  });
});
