import { ModifyQuotationGeneralData } from './modify-quotation-general-data.use-case';
import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';

describe('ModifyQuotationGeneralData', () => {
  let world: QuotingWorld;
  let useCase: ModifyQuotationGeneralData;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new ModifyQuotationGeneralData(world.quotations);
  });

  it('guarda el dólar, el plazo y las notas sin cambiar la cotización', async () => {
    world.quotation();

    const result = await useCase.execute({
      quotationId: QUOTATION_ID,
      exchangeRate: 1100,
      validityDays: 10,
      notes: 'Revisado',
    });

    const saved = await world.quotations.findById(QUOTATION_ID);
    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect([saved?.getExchangeRate(), saved?.getValidityDays(), saved?.getNotes()]).toEqual([1100, 10, 'Revisado']);
    expect(saved?.getId()).toBe(QUOTATION_ID);
    expect(saved?.getSequence()).toBe(1);
    expect(await world.quotations.statusesByRequest(10)).toHaveLength(1);
  });

  it('informa una cotización inexistente', async () => {
    await expect(useCase.execute({ quotationId: 99, notes: 'x' })).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza modificar una cotización emitida y no la cambia', async () => {
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, exchangeRate: 1100 })).rejects.toThrow(QuotationNotDraft);

    expect((await world.quotations.findById(QUOTATION_ID))?.getExchangeRate()).toBe(1050);
  });
});
