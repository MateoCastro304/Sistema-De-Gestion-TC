import { GetPartQuotationHistory } from './get-part-quotation-history.use-case';
import { ItemWorkOrder, ItemWorkOrders } from '../../../domain/ports/item-work-orders.port';
import { PartAppearanceRecord } from '../../../domain/value-objects/part-appearance.vo';
import { InMemoryPartHistoryReader } from '../../../../infrastructure/persistence/in-memory/in-memory-part-history.reader';
import { FakePartDirectory } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';

class StubItemWorkOrders extends ItemWorkOrders {
  workOrders: ItemWorkOrder[] = [];

  async findByItemIds(quoteItemIds: number[]): Promise<ItemWorkOrder[]> {
    return this.workOrders.filter((order) => quoteItemIds.includes(order.quoteItemId));
  }
}

describe('GetPartQuotationHistory', () => {
  const FACTORY_ID = 2;

  let parts: FakePartDirectory;
  let reader: InMemoryPartHistoryReader;
  let workOrders: StubItemWorkOrders;
  let useCase: GetPartQuotationHistory;

  beforeEach(() => {
    parts = new FakePartDirectory();
    reader = new InMemoryPartHistoryReader();
    workOrders = new StubItemWorkOrders();
    useCase = new GetPartQuotationHistory(parts, reader, workOrders);
  });

  const history = (drawing = 'P-450') => useCase.execute({ factoryId: FACTORY_ID, drawing });

  const appears = (
    partId: number,
    itemId: number,
    overrides: {
      quotation?: Partial<PartAppearanceRecord['quotation']>;
      root?: Partial<PartAppearanceRecord['root']>;
    } = {},
  ) =>
    reader.appearances.push({
      partId,
      quotation: {
        id: 4,
        code: 'COT-98-2',
        status: 'QUOTED',
        requestNumber: 98,
        sequence: 2,
        quotedAt: '2026-09-30',
        currency: 'USD',
        exchangeRate: 1350,
        notes: 'Precio especial por volumen.',
        ...overrides.quotation,
      },
      lineage: [{ itemId, quantity: 10 }],
      root: { position: 1, unitPrice: 41.2, agreedUnitPrice: null, ...overrides.root },
    });

  const anOrder = (quoteItemId: number, id: number): ItemWorkOrder => ({
    quoteItemId,
    id,
    code: `OT-${id}`,
    status: 'PENDING',
    delayed: false,
    agreedDeliveryDate: '2026-10-30',
  });

  describe('grupos', () => {
    it('trae un grupo por pieza, con todas las revisiones y variantes, de la cotización más reciente a la más antigua', async () => {
      const revisionB = parts.add(FACTORY_ID, { revision: 'B' });
      const variant = parts.add(FACTORY_ID, { revision: 'B', variant: 'con chaveta' });
      const revisionA = parts.add(FACTORY_ID, { revision: 'A' });
      appears(revisionA.id, 11, { quotation: { code: 'COT-98-2', quotedAt: '2026-09-30' } });
      appears(revisionA.id, 21, { quotation: { code: 'COT-120-1', quotedAt: '2026-11-12' } });

      const groups = await history();

      expect(groups.map((group) => group.part.id)).toEqual([revisionA.id, revisionB.id, variant.id]);
      expect(groups[0].quotations.map((entry) => entry.quotationCode)).toEqual(['COT-120-1', 'COT-98-2']);
    });

    it('deja sin cotizaciones el grupo de una pieza que no tiene ninguna emitida', async () => {
      const part = parts.add(FACTORY_ID);

      expect(await history()).toEqual([{ part: expect.objectContaining({ id: part.id }), quotations: [] }]);
    });

    it('sin piezas para el texto no trae grupos', async () => {
      parts.add(FACTORY_ID);

      expect(await history('P-999')).toEqual([]);
    });

    it('busca también las piezas sin plano por su código interno', async () => {
      const piece = parts.add(FACTORY_ID, { drawingNumber: null, revision: null, internalCode: 'OXY-0001' });

      const groups = await history('OXY-0001');

      expect(groups.map((group) => group.part.id)).toEqual([piece.id]);
    });
  });

  describe('cada cotización', () => {
    it('informa los datos de la aparición, sin desvío de costo', async () => {
      const part = parts.add(FACTORY_ID);
      appears(part.id, 11);

      const [group] = await history();

      expect(group.quotations).toEqual([
        {
          quotationId: 4,
          quotationCode: 'COT-98-2',
          quotationStatus: 'QUOTED',
          quotedAt: '2026-09-30',
          currency: 'USD',
          exchangeRate: 1350,
          itemId: 11,
          itemPosition: 1,
          isComponent: false,
          quantity: 10,
          unitPrice: 41.2,
          awarded: false,
          costDeviation: null,
          notes: 'Precio especial por volumen.',
          workOrderId: null,
        },
      ]);
    });

    it('trae una fila por cada vez que la pieza figura en una cotización', async () => {
      const part = parts.add(FACTORY_ID);
      appears(part.id, 11, { root: { position: 1 } });
      appears(part.id, 12, { root: { position: 2 } });

      const [group] = await history();

      expect(group.quotations.map((entry) => entry.itemId)).toEqual([11, 12]);
    });

    it('en una adjudicación parcial, marca y enlaza la orden de trabajo solo en el ítem adjudicado', async () => {
      const part = parts.add(FACTORY_ID);
      const quotation = { status: 'PARTIALLY_AWARDED' as const };
      appears(part.id, 11, { quotation, root: { position: 1, agreedUnitPrice: 40 } });
      appears(part.id, 12, { quotation, root: { position: 2 } });
      workOrders.workOrders = [anOrder(11, 33)];

      const [group] = await history();

      expect(group.quotations.map(({ itemId, awarded, workOrderId }) => ({ itemId, awarded, workOrderId }))).toEqual([
        { itemId: 11, awarded: true, workOrderId: 33 },
        { itemId: 12, awarded: false, workOrderId: null },
      ]);
    });

    it('informa el estado guardado, también en una cotizada que ya pasó su vencimiento', async () => {
      const part = parts.add(FACTORY_ID);
      appears(part.id, 11, { quotation: { status: 'QUOTED', quotedAt: '2020-01-01' } });

      const [group] = await history();

      expect(group.quotations[0].quotationStatus).toBe('QUOTED');
    });
  });
});
