import { PartKey } from './part-key.vo';

describe('PartKey', () => {
  describe('of()', () => {
    it.each([['p450'], ['P 450'], ['P-450 '], ['  p - 4 5 0'], ['P‑450']])(
      'reconoce "%s" como la misma clave que P-450',
      (raw) => {
        expect(PartKey.of(raw).equals(PartKey.of('P-450'))).toBe(true);
        expect(PartKey.of(raw).getValue()).toBe('p450');
      },
    );

    it('ignora acentos y mayúsculas', () => {
      expect(PartKey.of('Ángel Ñandú Ó').getValue()).toBe('angelnanduo');
    });

    it.each([[undefined], [null], [''], ['  '], [' - ']])('da clave vacía cuando llega %p', (raw) => {
      expect(PartKey.of(raw).getValue()).toBe('');
      expect(PartKey.of(raw).isEmpty()).toBe(true);
    });

    it('distingue claves distintas', () => {
      expect(PartKey.of('P-450').equals(PartKey.of('P-451'))).toBe(false);
    });
  });
});
