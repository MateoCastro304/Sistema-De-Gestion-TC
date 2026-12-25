import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import { RemoveQuoteItem } from './remove-quote-item.use-case';
import { Quotation } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuoteItemNotFound } from '../../../domain/errors/quote-item-not-found.error';

describe('RemoveQuoteItem', () => {
  let world: QuotingWorld;
  let useCase: RemoveQuoteItem;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new RemoveQuoteItem(world.quotations, world.parts, world.transactions);
  });

  /** Una cotización con un ítem por cada id de pieza dado. */
  const seedWithParts = (partIds: number[]) =>
    world.quotations.seed(
      Quotation.reconstruct({
        id: QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status: 'DRAFT',
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: partIds.map((partId, index) =>
          QuoteItem.create(world.itemProps(partId), world.itemCatalog()).withId(index + 1),
        ),
        details: aDraftDetails(),
      }),
    );

  it('elimina el ítem y la pieza que solo figuraba en él', async () => {
    const [first, second] = [world.parts.add(FACTORY_ID), world.parts.add(FACTORY_ID)];
    seedWithParts([first.id, second.id]);

    await useCase.execute({ quotationId: QUOTATION_ID, itemId: 1 });

    expect((await world.quotations.findById(QUOTATION_ID))!.getItems().map((item) => item.getId())).toEqual([2]);
    expect(world.parts.deleted).toEqual([first.id]);
  });

  it('conserva la pieza si otro ítem la usa', async () => {
    const part = world.parts.add(FACTORY_ID);
    seedWithParts([part.id, part.id]);

    await useCase.execute({ quotationId: QUOTATION_ID, itemId: 1 });

    expect(world.parts.deleted).toEqual([]);
  });

  it('elimina las piezas que solo figuraban en el conjunto y sus componentes', async () => {
    const [root, box, lid, shared] = [1, 2, 3, 4].map(() => world.parts.add(FACTORY_ID).id);
    const component = (partId: number) => ({
      partId,
      description: 'x',
      quantityPerAssembly: 1,
      material: world.itemProps(partId).material,
    });
    let id = 61;
    const assembly = QuoteItem.create(
      world.itemProps(root, {
        type: 'ASSEMBLY',
        components: [{ ...component(box), type: 'ASSEMBLY', components: [component(lid)] }, component(shared)],
      }),
      world.itemCatalog(),
    ).withIds(() => id++);
    const other = QuoteItem.create(world.itemProps(shared), world.itemCatalog()).withId(90);
    world.quotations.seed(
      Quotation.reconstruct({
        id: QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status: 'DRAFT',
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: [assembly, other],
        details: aDraftDetails(),
      }),
    );

    await useCase.execute({ quotationId: QUOTATION_ID, itemId: 61 });

    expect(world.parts.deleted).toEqual([root, box, lid]);
  });

  it('rechaza una cotización inexistente', async () => {
    await expect(useCase.execute({ quotationId: 9, itemId: 1 })).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza un ítem que no es de la cotización', async () => {
    world.quotation({ items: 1 });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, itemId: 9 })).rejects.toThrow(QuoteItemNotFound);
  });

  it('rechaza una cotización que no es un borrador sin eliminar la pieza', async () => {
    world.quotation({ status: 'QUOTED', items: 1 });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, itemId: 1 })).rejects.toThrow(QuotationNotDraft);
    expect(world.parts.deleted).toEqual([]);
  });
});
