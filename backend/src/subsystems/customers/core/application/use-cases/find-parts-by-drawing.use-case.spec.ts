import { FindPartsByDrawing } from './find-parts-by-drawing.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';

describe('FindPartsByDrawing', () => {
  let world: CustomersWorld;
  let useCase: FindPartsByDrawing;
  let factoryId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new FindPartsByDrawing(world.parts, world.factories);
    factoryId = (await world.factory()).getId() as number;
  });

  it('separa la pieza y sus variantes de las otras revisiones', async () => {
    const revisionA = await world.part(factoryId, { revision: 'A' });
    const revisionB = await world.part(factoryId, { revision: 'B' });
    const variant = await world.part(factoryId, { revision: 'B', variant: 'Con rosca' });

    const result = await useCase.execute({ factoryId, drawingNumber: 'p450', revision: 'b' });

    expect(result.exactMatches.map((part) => part.getId())).toEqual([revisionB.getId(), variant.getId()]);
    expect(result.otherVersions.map((part) => part.getId())).toEqual([revisionA.getId()]);
  });

  it('sin revisión busca la pieza sin revisión', async () => {
    const withoutRevision = await world.part(factoryId, { revision: null });
    await world.part(factoryId, { revision: 'B' });

    const result = await useCase.execute({ factoryId, drawingNumber: 'P-450' });

    expect(result.exactMatches.map((part) => part.getId())).toEqual([withoutRevision.getId()]);
    expect(result.otherVersions).toHaveLength(1);
  });

  it('no muestra piezas de otra fábrica', async () => {
    const other = (await world.factory({ code: 'EDA', cuit: null, name: 'Otra' })).getId() as number;
    await world.part(other);

    const result = await useCase.execute({ factoryId, drawingNumber: 'P-450', revision: 'B' });

    expect(result).toEqual({ exactMatches: [], otherVersions: [] });
  });

  it('rechaza una fábrica inexistente', async () => {
    await expect(useCase.execute({ factoryId: 99, drawingNumber: 'P-450' })).rejects.toThrow(FactoryNotFound);
  });
});
