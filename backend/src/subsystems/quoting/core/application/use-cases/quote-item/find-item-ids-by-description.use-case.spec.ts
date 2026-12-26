import { InMemoryWorkOrderItemReader } from '../../../../infrastructure/persistence/in-memory/in-memory-work-order-item.reader';
import { FindItemIdsByDescription } from './find-item-ids-by-description.use-case';

describe('FindItemIdsByDescription', () => {
  const items = new InMemoryWorkOrderItemReader();
  items.add({ description: 'Eje de transmisión Ø 40' });
  items.add({ description: 'Brida ciega' });
  items.add({ description: 'Reparación de eje' });
  const useCase = new FindItemIdsByDescription(items);

  it('devuelve todos los ítems cuya descripción contiene el texto', async () => {
    await expect(useCase.execute('eje')).resolves.toEqual([1, 3]);
  });

  it('no distingue mayúsculas, acentos ni espacios repetidos', async () => {
    await expect(useCase.execute('  TRANSMISION   ø ')).resolves.toEqual([1]);
  });

  it('devuelve una lista vacía si nada coincide', async () => {
    await expect(useCase.execute('engranaje')).resolves.toEqual([]);
  });
});
