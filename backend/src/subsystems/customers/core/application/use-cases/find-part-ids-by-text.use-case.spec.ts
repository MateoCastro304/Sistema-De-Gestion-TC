import { FindPartIdsByText } from './find-part-ids-by-text.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';

describe('FindPartIdsByText', () => {
  it('encuentra por plano o por código interno, parcial y sin distinguir mayúsculas, espacios ni guiones', async () => {
    const world = new CustomersWorld();
    const factoryId = (await world.factory()).getId() as number;
    const revisionA = await world.part(factoryId, { drawingNumber: 'P-450', revision: 'A' });
    const revisionB = await world.part(factoryId, { drawingNumber: 'P-450', revision: 'B' });
    const similar = await world.part(factoryId, { drawingNumber: 'P-4501' });
    await world.part(factoryId, { drawingNumber: 'Z-900' });
    const withoutDrawing = await world.part(factoryId, { drawingNumber: null, name: 'Buje' });
    const useCase = new FindPartIdsByText(world.parts);

    expect(await useCase.execute('p45')).toEqual([revisionA, revisionB, similar].map((part) => part.getId()));
    expect(await useCase.execute(' P 450')).toEqual([revisionA, revisionB, similar].map((part) => part.getId()));
    expect(await useCase.execute(withoutDrawing.getInternalCode() as string)).toEqual([withoutDrawing.getId()]);
    expect(await useCase.execute('xyz')).toEqual([]);
    expect(await useCase.execute(' - ')).toEqual([]);
  });
});
