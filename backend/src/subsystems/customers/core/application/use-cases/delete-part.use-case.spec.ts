import { DeletePart } from './delete-part.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { PartNotFound } from '../../domain/errors/part-not-found.error';

describe('DeletePart', () => {
  it('elimina la pieza', async () => {
    const world = new CustomersWorld();
    const factoryId = (await world.factory()).getId() as number;
    const part = await world.part(factoryId);

    await new DeletePart(world.parts).execute(part.getId() as number);

    expect(await world.parts.findById(part.getId() as number)).toBeNull();
  });

  it('rechaza una pieza inexistente', async () => {
    await expect(new DeletePart(new CustomersWorld().parts).execute(99)).rejects.toThrow(PartNotFound);
  });
});
