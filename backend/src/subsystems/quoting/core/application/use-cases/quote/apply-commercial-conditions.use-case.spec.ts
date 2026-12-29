import { ApplyCommercialConditions } from './apply-commercial-conditions.use-case';
import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';

describe('ApplyCommercialConditions', () => {
  let world: QuotingWorld;
  let useCase: ApplyCommercialConditions;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new ApplyCommercialConditions(world.quotations, world.transactions);
  });

  it('guarda las condiciones de la cotización y de sus ítems', async () => {
    world.quotation({ items: 1 });

    await useCase.execute({
      quotationId: QUOTATION_ID,
      conditions: {
        paymentTerms: '30 días fecha factura',
        generalDiscount: { percentage: 3, reason: 'Cliente frecuente' },
        itemDiscounts: [{ itemId: 1, percentage: 10, reason: 'Volumen' }],
        downPaymentPercentage: 30,
      },
    });

    const saved = (await world.quotations.findById(QUOTATION_ID))!;
    expect(saved.getPaymentTerms()).toBe('30 días fecha factura');
    expect(saved.getGeneralDiscountPercentage()).toBe(3);
    expect(saved.getGeneralDiscountReason()).toBe('Cliente frecuente');
    expect(saved.getDownPaymentPercentage()).toBe(30);
    expect(saved.getItem(1).getDiscount()).toEqual({ percentage: 10, reason: 'Volumen' });
  });

  it('informa la cotización inexistente antes de revisar los ítems', async () => {
    await expect(
      useCase.execute({
        quotationId: 9,
        conditions: { paymentTerms: 'Contado', itemDiscounts: [{ itemId: 99, percentage: 10, reason: 'x' }] },
      }),
    ).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza los datos inválidos antes de buscar la cotización', async () => {
    await expect(useCase.execute({ quotationId: 9, conditions: { paymentTerms: '' } })).rejects.toThrow(
      QuotingValidationError,
    );
  });
});
