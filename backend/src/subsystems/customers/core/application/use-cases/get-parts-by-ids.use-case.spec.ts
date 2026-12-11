import { GetPartsByIds } from './get-parts-by-ids.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';

describe('GetPartsByIds', () => {
  it('devuelve las piezas que existen entre los ids pedidos', async () => {
    const world = new CustomersWorld();
    const factoryId = (await world.factory()).getId() as number;
    const revisionA = await world.part(factoryId, { revision: 'A' });
    const revisionB = await world.part(factoryId, { revision: 'B' });

    const parts = await new GetPartsByIds(world.parts).execute([
      revisionB.getId() as number,
      99,
      revisionA.getId() as number,
    ]);

    expect(parts.map((part) => part.getId())).toEqual([revisionB.getId(), revisionA.getId()]);
  });
});
