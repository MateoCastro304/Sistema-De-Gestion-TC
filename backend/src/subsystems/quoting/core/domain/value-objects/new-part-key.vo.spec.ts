import { NewPartKey, NewPartSelection } from './new-part-key.vo';

describe('NewPartKey', () => {
  const key = (part: NewPartSelection) => NewPartKey.of(part).getValue();

  it('es la misma pieza aunque el plano, la revisión y la variante estén escritos distinto', () => {
    expect(key({ mode: 'NEW', drawingNumber: 'P-210', revision: 'B', variant: 'Níquel', name: 'Eje' })).toBe(
      key({ mode: 'NEW', drawingNumber: 'p 210', revision: ' b ', variant: 'niquel', name: 'Otro nombre' }),
    );
  });

  it.each([
    ['la revisión', { revision: 'C' }],
    ['la variante', { variant: 'cromada' }],
    ['el plano', { drawingNumber: 'P-211' }],
  ])('son piezas distintas si cambia %s', (_label, change) => {
    const part = { mode: 'NEW' as const, drawingNumber: 'P-210', revision: 'B', variant: null, name: 'Eje' };

    expect(key({ ...part, ...change })).not.toBe(key(part));
  });

  it('sin plano, es la misma pieza si el nombre es el mismo', () => {
    expect(key({ mode: 'NEW_WITHOUT_DRAWING', name: 'Separador' })).toBe(
      key({ mode: 'NEW_WITHOUT_DRAWING', name: '  SEPARADOR ' }),
    );
    expect(key({ mode: 'NEW_WITHOUT_DRAWING', name: 'Separador' })).not.toBe(
      key({ mode: 'NEW_WITHOUT_DRAWING', name: 'Tapa' }),
    );
  });

  it('no confunde una pieza sin plano con una que tiene de plano ese texto', () => {
    expect(key({ mode: 'NEW_WITHOUT_DRAWING', name: 'P210' })).not.toBe(
      key({ mode: 'NEW', drawingNumber: 'P210', name: 'P210' }),
    );
  });
});
