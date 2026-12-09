import { CommercialConditions, CommercialConditionsInput } from './commercial-conditions.vo';
import { QuotingValidationError } from '../errors/quoting-validation.error';

describe('CommercialConditions', () => {
  const RANGE = 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)';
  const terms = '30 días fecha factura';

  const errorOf = (input: CommercialConditionsInput) => {
    try {
      CommercialConditions.create(input);
    } catch (error) {
      const { field, message } = error as QuotingValidationError;
      return { field, message };
    }
    return null;
  };

  it.each([undefined, null, '', '   '])('rechaza la condición de pago %j', (paymentTerms) => {
    expect(errorOf({ paymentTerms })).toEqual({
      field: 'paymentTerms',
      message: 'La condición de pago es obligatoria',
    });
  });

  it('recorta la condición de pago y los motivos', () => {
    const conditions = CommercialConditions.create({
      paymentTerms: `  ${terms}  `,
      generalDiscount: { percentage: 3, reason: '  Volumen  ' },
      itemDiscounts: [{ itemId: 1, percentage: 10, reason: '  Volumen  ' }],
    });

    expect(conditions.getPaymentTerms()).toBe(terms);
    expect(conditions.getGeneralDiscount()?.reason).toBe('Volumen');
    expect(conditions.getItemDiscounts()[0].reason).toBe('Volumen');
  });

  it('cuenta los 200 caracteres sin los espacios de los extremos', () => {
    const text = 'a'.repeat(200);

    const conditions = CommercialConditions.create({
      paymentTerms: ` ${text} `,
      generalDiscount: { percentage: 3, reason: ` ${text} ` },
    });

    expect(conditions.getPaymentTerms()).toBe(text);
    expect(conditions.getGeneralDiscount()?.reason).toBe(text);
  });

  it('rechaza una condición de pago o un motivo de 201 caracteres', () => {
    const text = 'a'.repeat(201);

    expect(errorOf({ paymentTerms: text })).toEqual({
      field: 'paymentTerms',
      message: 'La condición de pago admite hasta 200 caracteres',
    });
    expect(errorOf({ paymentTerms: terms, itemDiscounts: [{ itemId: 1, percentage: 10, reason: text }] })).toEqual({
      field: 'itemDiscounts[0].reason',
      message: 'El motivo del descuento admite hasta 200 caracteres',
    });
  });

  it.each([undefined, '', '   '])('rechaza un descuento con el motivo %j', (reason) => {
    expect(errorOf({ paymentTerms: terms, generalDiscount: { percentage: 3, reason } })).toEqual({
      field: 'generalDiscount.reason',
      message: 'El motivo del descuento es obligatorio',
    });
  });

  it('rechaza un descuento sin porcentaje', () => {
    const message = 'Ingresá el porcentaje del descuento';

    expect(errorOf({ paymentTerms: terms, generalDiscount: { reason: 'x' } })).toEqual({
      field: 'generalDiscount.percentage',
      message,
    });
    expect(errorOf({ paymentTerms: terms, itemDiscounts: [{ itemId: 1, reason: 'x' }] })).toEqual({
      field: 'itemDiscounts[0].percentage',
      message,
    });
  });

  it.each([0, 100, -5, 150, 10.555])('rechaza el porcentaje %p en descuentos y seña', (percentage) => {
    const discount = { percentage, reason: 'x' };

    expect(errorOf({ paymentTerms: terms, generalDiscount: discount })).toEqual({
      field: 'generalDiscount.percentage',
      message: RANGE,
    });
    expect(errorOf({ paymentTerms: terms, itemDiscounts: [{ itemId: 1, ...discount }] })).toEqual({
      field: 'itemDiscounts[0].percentage',
      message: RANGE,
    });
    expect(errorOf({ paymentTerms: terms, downPaymentPercentage: percentage })).toEqual({
      field: 'downPaymentPercentage',
      message: RANGE,
    });
  });

  it.each([0.01, 99.99])('acepta el porcentaje %p', (percentage) => {
    expect(errorOf({ paymentTerms: terms, downPaymentPercentage: percentage })).toBeNull();
  });

  it('sin descuentos ni seña, o con null, no tiene ninguno', () => {
    const empty = CommercialConditions.create({ paymentTerms: terms });
    const nulls = CommercialConditions.create({
      paymentTerms: terms,
      generalDiscount: null,
      itemDiscounts: null,
      downPaymentPercentage: null,
    });

    expect(empty.getGeneralDiscount()).toBeNull();
    expect(empty.getItemDiscounts()).toEqual([]);
    expect(empty.getDownPaymentPercentage()).toBeNull();
    expect(empty.equals(nulls)).toBe(true);
  });
});
