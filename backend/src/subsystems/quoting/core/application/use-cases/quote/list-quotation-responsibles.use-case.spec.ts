import { QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { ListQuotationResponsibles } from './list-quotation-responsibles.use-case';

describe('ListQuotationResponsibles', () => {
  it('devuelve los responsables ordenados por nombre y apellido', async () => {
    const world = new QuotingWorld();
    world.list.responsibles = [3, 7];

    const result = await new ListQuotationResponsibles(world.list, world.staff).execute();

    expect(result).toEqual([
      { id: 7, firstName: 'Daniel', lastName: 'Castro' },
      { id: 3, firstName: 'Federico', lastName: 'Paz' },
    ]);
  });

  it('devuelve una lista vacía si nadie creó cotizaciones', async () => {
    const world = new QuotingWorld();

    expect(await new ListQuotationResponsibles(world.list, world.staff).execute()).toEqual([]);
  });
});
