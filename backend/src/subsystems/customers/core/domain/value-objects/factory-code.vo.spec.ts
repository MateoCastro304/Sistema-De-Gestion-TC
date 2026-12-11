import { FactoryCode } from './factory-code.vo';
import { FactoryValidationError } from '../errors/factory-validation.error';

describe('FactoryCode', () => {
  describe('create()', () => {
    it.each([
      ['oxy', 'OXY'],
      ['  msj ', 'MSJ'],
      ['123', '123'],
      ['a1B', 'A1B'],
    ])('guarda "%s" como "%s"', (raw, expected) => {
      expect(FactoryCode.create(raw).getValue()).toBe(expected);
    });

    it.each([[undefined], [null], [''], ['   ']])('exige el código cuando llega %p', (raw) => {
      expect(() => FactoryCode.create(raw)).toThrow(
        expect.objectContaining({ field: 'code', message: 'El código es obligatorio' }),
      );
    });

    it.each([['OX'], ['OXYC'], ['O-X'], ['O X'], ['ÓXY']])('rechaza "%s" por su formato', (raw) => {
      expect(() => FactoryCode.create(raw)).toThrow(FactoryValidationError);
      expect(() => FactoryCode.create(raw)).toThrow(
        expect.objectContaining({
          field: 'code',
          message:
            'Formato inválido: el código tiene exactamente 3 caracteres, letras, números o ambos (por ejemplo, OXY, 123 o A1B)',
        }),
      );
    });
  });

  describe('equals()', () => {
    it('no distingue mayúsculas', () => {
      expect(FactoryCode.create('oxy').equals(FactoryCode.create('OXY'))).toBe(true);
    });

    it('distingue códigos distintos', () => {
      expect(FactoryCode.create('OXY').equals(FactoryCode.create('OXZ'))).toBe(false);
    });
  });
});
