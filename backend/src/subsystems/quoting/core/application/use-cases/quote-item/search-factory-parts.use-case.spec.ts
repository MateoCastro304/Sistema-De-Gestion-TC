import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import { SearchFactoryParts } from './search-factory-parts.use-case';
import { ByDrawingCriteria, WithoutDrawingCriteria } from '../../../domain/part-search-criteria';
import { Quotation } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import { FACTORY_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';

describe('SearchFactoryParts', () => {
  let world: QuotingWorld;
  let useCase: SearchFactoryParts;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new SearchFactoryParts(world.parts, world.quotations);
  });

  const seedQuotation = (id: number, status: 'DRAFT' | 'QUOTED', partIds: number[]) =>
    world.quotations.seed(
      Quotation.reconstruct({
        id,
        quoteRequestId: 10,
        factoryId: FACTORY_ID,
        status,
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: partIds.map((partId, index) =>
          QuoteItem.create(world.itemProps(partId), world.itemCatalog()).withId(id * 10 + index),
        ),
        details: aDraftDetails(),
      }),
    );

  describe('por plano', () => {
    it('cuenta las cotizaciones emitidas de cada pieza, una vez por cotización', async () => {
      const revisionB = world.parts.add(FACTORY_ID, { revision: 'B' });
      const revisionA = world.parts.add(FACTORY_ID, { revision: 'A' });
      seedQuotation(1, 'QUOTED', [revisionB.id, revisionB.id]);
      seedQuotation(2, 'QUOTED', [revisionB.id, revisionA.id]);

      const result = await useCase.execute({ factoryId: FACTORY_ID, criteria: new ByDrawingCriteria('P-450', 'B') });

      expect(result.exact.map((part) => [part.id, part.issuedQuotationCount])).toEqual([[revisionB.id, 2]]);
      expect(result.others.map((part) => [part.id, part.issuedQuotationCount])).toEqual([[revisionA.id, 1]]);
      expect(result.nextInternalCode).toBeNull();
    });

    it('informa 0 para una pieza que solo figura en borradores', async () => {
      const part = world.parts.add(FACTORY_ID);
      seedQuotation(1, 'DRAFT', [part.id]);

      const result = await useCase.execute({ factoryId: FACTORY_ID, criteria: new ByDrawingCriteria('P-450', 'B') });

      expect(result.exact[0].issuedQuotationCount).toBe(0);
    });
  });

  describe('sin plano', () => {
    it('suma el conteo a las piezas y conserva el código siguiente', async () => {
      const part = world.parts.add(FACTORY_ID, { drawingNumber: null, revision: null, internalCode: 'OXY-0001' });
      seedQuotation(1, 'QUOTED', [part.id]);

      const result = await useCase.execute({ factoryId: FACTORY_ID, criteria: new WithoutDrawingCriteria() });

      expect(result.exact.map((item) => [item.internalCode, item.issuedQuotationCount])).toEqual([['OXY-0001', 1]]);
      expect(result.others).toEqual([]);
      expect(result.nextInternalCode).toBe('OXY-0001');
    });
  });
});
