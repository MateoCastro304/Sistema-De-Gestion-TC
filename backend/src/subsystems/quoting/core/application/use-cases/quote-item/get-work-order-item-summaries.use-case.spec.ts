import { InMemoryWorkOrderItemReader } from '../../../../infrastructure/persistence/in-memory/in-memory-work-order-item.reader';
import {
  FakePartDirectory,
  FakeRequesterDirectory,
} from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { GetWorkOrderItemSummaries } from './get-work-order-item-summaries.use-case';

describe('GetWorkOrderItemSummaries', () => {
  let items: InMemoryWorkOrderItemReader;
  let parts: FakePartDirectory;
  let requesters: FakeRequesterDirectory;
  let useCase: GetWorkOrderItemSummaries;

  beforeEach(() => {
    items = new InMemoryWorkOrderItemReader();
    parts = new FakePartDirectory();
    requesters = new FakeRequesterDirectory();
    useCase = new GetWorkOrderItemSummaries(items, parts, requesters);
  });

  it('une el ítem con su cotización, su cliente y su pieza, sin importes', async () => {
    const part = parts.add(1);
    items.add({ itemId: 42, itemPosition: 2, partId: part.id });

    await expect(useCase.execute([42])).resolves.toEqual([
      {
        itemId: 42,
        description: 'Eje de transmisión',
        quantity: 4,
        quotation: { id: 31, code: 'COT-123-1', itemId: 42, itemPosition: 2 },
        factory: { id: '1', legalName: 'OxyCAM', code: 'OXY' },
        manager: { factoryId: '1', id: '2', firstName: 'Martín', lastName: 'Pérez' },
        part,
      },
    ]);
  });

  it('pide una sola vez la fábrica y el encargado que comparten varios ítems', async () => {
    const part = parts.add(1);
    items.add({ itemId: 1, partId: part.id });
    items.add({ itemId: 2, partId: part.id });
    const factory = jest.spyOn(requesters, 'factory');
    const manager = jest.spyOn(requesters, 'manager');

    await expect(useCase.execute([1, 2])).resolves.toHaveLength(2);

    expect(factory).toHaveBeenCalledTimes(1);
    expect(manager).toHaveBeenCalledTimes(1);
  });

  it('omite los ítems que no existen', async () => {
    await expect(useCase.execute([99])).resolves.toEqual([]);
  });
});
