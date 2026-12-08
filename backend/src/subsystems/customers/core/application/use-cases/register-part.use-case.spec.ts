import { RegisterPart } from './register-part.use-case';
import { CustomersWorld } from '../../../infrastructure/persistence/in-memory/customers-world';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { PartNotFound } from '../../domain/errors/part-not-found.error';
import { PartValidationError } from '../../domain/errors/part-validation.error';
import { PartAlreadyExists } from '../../domain/errors/part-already-exists.error';
import { PartInternalCodeTaken } from '../../domain/errors/part-internal-code-taken.error';

describe('RegisterPart', () => {
  let world: CustomersWorld;
  let useCase: RegisterPart;
  let factoryId: number;

  beforeEach(async () => {
    world = new CustomersWorld();
    useCase = new RegisterPart(world.parts, world.factories, world.clock);
    factoryId = (await world.factory({ code: 'OXY' })).getId() as number;
  });

  const newPart = (overrides: Record<string, unknown> = {}) => ({
    factoryId,
    createdByUserId: 7,
    part: { mode: 'NEW' as const, drawingNumber: 'P-450', revision: 'B', name: 'Brida ciega 4"', ...overrides },
  });

  it('registra una pieza nueva en la fábrica y la guarda con su id', async () => {
    const part = await useCase.execute(newPart());

    expect(part.getId()).not.toBeNull();
    expect(part.getFactoryId()).toBe(factoryId);
    expect(part.getCreatedByUserId()).toBe(7);
    expect(await world.parts.findById(part.getId() as number)).not.toBeNull();
  });

  it('rechaza una fábrica inexistente', async () => {
    await expect(useCase.execute({ ...newPart(), factoryId: 99 })).rejects.toThrow(FactoryNotFound);
  });

  it('reconoce la pieza ya registrada aunque el plano se escriba distinto', async () => {
    await world.part(factoryId);

    await expect(useCase.execute(newPart({ drawingNumber: 'p 450' }))).rejects.toThrow(PartAlreadyExists);
  });

  it('registra una pieza con el mismo plano de otra fábrica', async () => {
    const other = (await world.factory({ code: 'EDA', cuit: null, name: 'Otra' })).getId() as number;
    await world.part(other);

    const part = await useCase.execute(newPart());

    expect(part.getFactoryId()).toBe(factoryId);
  });

  describe('con una pieza existente', () => {
    it('devuelve la pieza de la fábrica, también sin plano', async () => {
      const withoutDrawing = await world.part(factoryId, { drawingNumber: null, revision: null, name: 'Tapa' });

      const part = await useCase.execute({
        factoryId,
        createdByUserId: 7,
        part: { mode: 'EXISTING', partId: withoutDrawing.getId() as number },
      });

      expect(part.getId()).toBe(withoutDrawing.getId());
    });

    it('rechaza una pieza de otra fábrica', async () => {
      const other = (await world.factory({ code: 'EDA', cuit: null, name: 'Otra' })).getId() as number;
      const foreign = await world.part(other);

      await expect(
        useCase.execute({ factoryId, createdByUserId: 7, part: { mode: 'EXISTING', partId: foreign.getId() as number } }),
      ).rejects.toThrow(expect.objectContaining({ field: 'part.partId' }));
    });

    it('rechaza una pieza inexistente', async () => {
      await expect(
        useCase.execute({ factoryId, createdByUserId: 7, part: { mode: 'EXISTING', partId: 99 } }),
      ).rejects.toThrow(PartNotFound);
    });
  });

  describe('sin plano', () => {
    const withoutDrawing = (name: string) => ({
      factoryId,
      createdByUserId: 7,
      part: { mode: 'NEW_WITHOUT_DRAWING' as const, name },
    });

    it('asigna los códigos internos correlativos de la fábrica', async () => {
      const first = await useCase.execute(withoutDrawing('Buje'));
      const second = await useCase.execute(withoutDrawing('Tapa'));

      expect([first.getInternalCode(), second.getInternalCode()]).toEqual(['OXY-0001', 'OXY-0002']);
    });

    it('exige el nombre', async () => {
      await expect(useCase.execute(withoutDrawing(''))).rejects.toThrow(PartValidationError);
    });

    it('recalcula el código interno si otro pedido tomó el mismo a la vez', async () => {
      const save = world.parts.save.bind(world.parts);
      const racing = jest.spyOn(world.parts, 'save').mockRejectedValueOnce(new PartInternalCodeTaken());
      racing.mockImplementation(save);

      const part = await useCase.execute(withoutDrawing('Buje'));

      expect(part.getInternalCode()).toBe('OXY-0001');
      expect(racing).toHaveBeenCalledTimes(2);
    });

    it('deja de reintentar a los 3 choques seguidos', async () => {
      jest.spyOn(world.parts, 'save').mockRejectedValue(new PartInternalCodeTaken());

      await expect(useCase.execute(withoutDrawing('Buje'))).rejects.toThrow(PartInternalCodeTaken);
      expect(world.parts.save).toHaveBeenCalledTimes(3);
    });
  });
});
