import { ListFactories } from './list-factories.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { Deactivation } from '../../domain/value-objects/deactivation.vo';

describe('ListFactories', () => {
  let world: CustomersWorld;
  let useCase: ListFactories;
  const base = { page: 1, limit: 20, includeInactive: false };

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new ListFactories(world.factories, world.managers);
    const category = await world.activeCategory();
    const categoryId = category.getId() as number;
    await world.factory({ code: 'EDA', name: 'EDASA', categoryId });
    await world.factory({ code: 'ZET', name: 'Zeta Ñandú', cuit: null, categoryId });
    const baja = await world.factory({ code: 'OLD', name: 'Vieja', cuit: '20-12345678-6', categoryId });
    baja.deactivate(Deactivation.create({ at: new Date(), userId: 1 }));
    await world.factories.update(baja);
  });

  it('por defecto lista solo las activas, ordenadas por nombre', async () => {
    const { items, total } = await useCase.execute(base);

    expect(items.map((i) => i.factory.getCode())).toEqual(['EDA', 'ZET']);
    expect(total).toBe(2);
  });

  it('con includeInactive suma las dadas de baja', async () => {
    const { total } = await useCase.execute({ ...base, includeInactive: true });

    expect(total).toBe(3);
  });

  it.each([
    ['nombre sin acentos ni mayúsculas', 'nandu'],
    ['código', 'eda'],
    ['CUIT sin guiones', '3071234567'],
    ['CUIT con guiones', '30-71234567'],
  ])('busca por %s', async (_caso, search) => {
    const { items } = await useCase.execute({ ...base, search });

    expect(items).toHaveLength(1);
  });

  it('informa la cantidad de encargados activos de cada fábrica', async () => {
    const [eda] = (await world.factories.findAll()).filter((f) => f.getCode() === 'EDA');
    await world.manager(eda.getId() as number);

    const { items } = await useCase.execute(base);

    expect(items.map((i) => i.activeManagerCount)).toEqual([1, 0]);
  });

  it('pagina y conserva el total', async () => {
    const { items, total } = await useCase.execute({ ...base, limit: 1, page: 2 });

    expect(items).toHaveLength(1);
    expect(total).toBe(2);
  });
});
