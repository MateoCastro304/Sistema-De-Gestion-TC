import { ReportOptions } from './report-options.vo';

describe('ReportOptions.create', () => {
  it('no muestra componentes cuando no se pide nada', () => {
    expect(ReportOptions.create({ discounts: 'INCLUDED' }).components).toBe('NONE');
  });

  it.each([
    ['NONE', 'ITEMIZED'],
    ['NONE', 'INCLUDED'],
    ['DESCRIPTION', 'ITEMIZED'],
    ['DESCRIPTION', 'INCLUDED'],
    ['WITH_PRICE', 'ITEMIZED'],
  ] as const)('admite %s con %s', (components, discounts) => {
    expect(ReportOptions.create({ components, discounts })).toMatchObject({ components, discounts });
  });

  it.each([
    ['falta discounts', {}],
    ['componentes con precio y descuentos incluidos', { components: 'WITH_PRICE', discounts: 'INCLUDED' } as const],
  ])('rechaza en discounts: %s', (_case, input) => {
    expect(() => ReportOptions.create(input)).toThrow(expect.objectContaining({ field: 'discounts' }));
  });
});
