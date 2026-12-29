import { DeleteQuotation } from './delete-quotation.use-case';
import { Quotation } from '../../../domain/entities/quotation.entity';
import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { StatusChange } from '../../../domain/value-objects/status-change.vo';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';

describe('DeleteQuotation', () => {
  let world: QuotingWorld;
  let useCase: DeleteQuotation;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new DeleteQuotation(
      world.quotations,
      world.requests,
      world.parts,
      world.transactions,
      new FakeClock('2026-11-20'),
    );
  });

  it('elimina la única cotización de la solicitud y esta vuelve a estar pendiente', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    world.quotation();

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect(await world.quotations.findById(QUOTATION_ID)).toBeNull();
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('PENDING');
    expect(world.transactions.runs).toBe(1);
  });

  it('registra en el historial que la solicitud volvió a pendiente, por quien eliminó el borrador', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    world.quotation();

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    const at = new Date('2026-11-20T12:00:00.000Z');
    expect(world.requests.statusChanges).toEqual([
      { requestId: REQUEST_ID, change: StatusChange.byUser('IN_QUOTATION', 'PENDING', at, 7) },
    ]);
  });

  it('si las que quedan están cerradas y alguna adjudicada, la solicitud pasa a concretada (T5)', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    world.quotation({ id: 2, status: 'AWARDED' });
    world.quotation({ id: QUOTATION_ID });

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('CONCLUDED');
    expect(world.requests.statusChanges.map(({ change }) => change.getTo())).toEqual(['CONCLUDED']);
  });

  it('si la solicitud tiene otra cotización, sigue en cotización', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    world.quotation({ id: 2, status: 'QUOTED' });
    world.quotation({ id: QUOTATION_ID });

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect(await world.quotations.findById(QUOTATION_ID)).toBeNull();
    expect(await world.quotations.findById(2)).not.toBeNull();
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('IN_QUOTATION');
  });

  it('elimina las piezas que solo figuraban en sus ítems y conserva las que usa otra cotización (RN47)', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    const ownPart = world.parts.add(FACTORY_ID);
    const sharedPart = world.parts.add(FACTORY_ID);
    const seedWith = (id: number, status: 'DRAFT' | 'QUOTED', partIds: number[]) =>
      world.quotations.seed(
        Quotation.reconstruct({
          id,
          quoteRequestId: REQUEST_ID,
          factoryId: FACTORY_ID,
          status,
          currency: 'ARS',
          generalDiscountPercentage: null,
          downPaymentPercentage: null,
          items: partIds.map((partId, index) =>
            QuoteItem.create(world.itemProps(partId), world.itemCatalog()).withId(id * 10 + index),
          ),
          details: aDraftDetails({ sequence: id }),
        }),
      );
    seedWith(2, 'QUOTED', [sharedPart.id]);
    seedWith(QUOTATION_ID, 'DRAFT', [ownPart.id, sharedPart.id]);

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect(world.parts.deleted).toEqual([ownPart.id]);
  });

  it('elimina también las piezas de los componentes', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    const [root, shaft] = [world.parts.add(FACTORY_ID).id, world.parts.add(FACTORY_ID).id];
    world.quotation().registerItem(
      world.itemProps(root, {
        type: 'ASSEMBLY',
        components: [
          { partId: shaft, description: 'Eje', quantityPerAssembly: 1, material: world.itemProps(shaft).material },
        ],
      }),
      world.itemCatalog(),
    );

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect(world.parts.deleted).toEqual([root, shaft]);
  });

  it('lee la solicitud con bloqueo, dentro de la transacción, antes de contar sus cotizaciones', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    world.quotation();

    await useCase.execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect(world.requests.lockedReads).toEqual([REQUEST_ID]);
    expect(world.transactions.runs).toBe(1);
  });

  it('informa una cotización inexistente', async () => {
    await expect(useCase.execute({ quotationId: 99, userId: 7 })).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza eliminar una cotización emitida y no toca la solicitud', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, userId: 7 })).rejects.toThrow(QuotationNotDraft);

    expect(await world.quotations.findById(QUOTATION_ID)).not.toBeNull();
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('IN_QUOTATION');
  });
});
