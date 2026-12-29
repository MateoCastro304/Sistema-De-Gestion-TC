import { ListPartsWithoutDrawing } from './list-parts-without-drawing.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';

describe('ListPartsWithoutDrawing', () => {
  let world: CustomersWorld;
  let useCase: ListPartsWithoutDrawing;
  let factoryId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new ListPartsWithoutDrawing(world.parts, world.factories);
    factoryId = (await world.factory({ code: 'OXY' })).getId() as number;
  });

  it('lista las piezas sin plano por código interno y informa el código siguiente', async () => {
    await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Buje' });
    await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Tapa' });
    await world.part(factoryId);

    const result = await useCase.execute(factoryId);

    expect(result.items.map((part) => part.getInternalCode())).toEqual(['OXY-0001', 'OXY-0002']);
    expect(result.nextInternalCode).toBe('OXY-0003');
  });

  it('informa el primer código cuando no hay piezas sin plano', async () => {
    expect(await useCase.execute(factoryId)).toEqual({ items: [], nextInternalCode: 'OXY-0001' });
  });

  it('con un código trae solo la pieza de ese código, sin distinguir mayúsculas, espacios ni guiones', async () => {
    await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Buje' });
    await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Tapa' });

    const result = await useCase.execute(factoryId, 'oxy 0001');

    expect(result.items.map((part) => part.getName())).toEqual(['Buje']);
  });

  it('con un texto que no es un código completo no trae ninguna', async () => {
    await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Buje' });

    expect((await useCase.execute(factoryId, 'OXY-000')).items).toEqual([]);
  });

  it('rechaza una fábrica inexistente', async () => {
    await expect(useCase.execute(99)).rejects.toThrow(FactoryNotFound);
  });
});
