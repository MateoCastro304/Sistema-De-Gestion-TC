import { GeneralData, GeneralDataRules } from './quotation-general-data.vo';

describe('GeneralData', () => {
  const valid = { exchangeRate: 1385.5, validityDays: 7, notes: null };

  it('acepta datos válidos', () => {
    expect(GeneralData.of(valid)).toMatchObject(valid);
  });

  describe('valor del dólar', () => {
    it.each([0, -1, 1.234, Number.NaN])('rechaza %s', (exchangeRate) => {
      expect(() => GeneralData.of({ ...valid, exchangeRate })).toThrow(
        expect.objectContaining({
          code: 'VALIDATION_ERROR',
          field: 'exchangeRate',
          message: 'El valor del dólar tiene que ser un número mayor a 0 (hasta dos decimales)',
        }),
      );
    });

    it('acepta dos decimales', () => {
      expect(() => GeneralData.of({ ...valid, exchangeRate: 0.01 })).not.toThrow();
    });
  });

  describe('plazo de validez', () => {
    it.each([0, -3, 2.5])('rechaza %s', (validityDays) => {
      expect(() => GeneralData.of({ ...valid, validityDays })).toThrow(
        expect.objectContaining({
          field: 'validityDays',
          message: 'El plazo de validez tiene que ser un número entero de días hábiles mayor a 0',
        }),
      );
    });

    it('acepta 365 y rechaza 366', () => {
      expect(() => GeneralData.of({ ...valid, validityDays: 365 })).not.toThrow();
      expect(() => GeneralData.of({ ...valid, validityDays: 366 })).toThrow(
        expect.objectContaining({ field: 'validityDays' }),
      );
    });
  });

  describe('notas', () => {
    it('acepta 1000 caracteres y rechaza 1001', () => {
      expect(() => GeneralData.of({ ...valid, notes: 'a'.repeat(1000) })).not.toThrow();
      expect(() => GeneralData.of({ ...valid, notes: 'a'.repeat(1001) })).toThrow(
        expect.objectContaining({ field: 'notes' }),
      );
    });
  });

  describe('with()', () => {
    it('cambia solo lo que llega', () => {
      const changed = GeneralData.of({ ...valid, notes: 'a' }).with({ validityDays: 10 });

      expect(changed).toMatchObject({ exchangeRate: 1385.5, validityDays: 10, notes: 'a' });
    });

    it('con notes en null borra las notas', () => {
      expect(GeneralData.of({ ...valid, notes: 'a' }).with({ notes: null }).notes).toBeNull();
    });
  });

  describe('reglas para un cuerpo mal formado', () => {
    it.each([undefined, null, ''])('piden el dólar y el plazo cuando llega %p', (value) => {
      expect(() => GeneralDataRules.exchangeRate(value)).toThrow(
        expect.objectContaining({ field: 'exchangeRate', message: 'Ingresá el valor del dólar' }),
      );
      expect(() => GeneralDataRules.validityDays(value)).toThrow(
        expect.objectContaining({ field: 'validityDays', message: 'Ingresá el plazo de validez' }),
      );
    });

    it('rechaza lo que no es un número o un texto', () => {
      expect(() => GeneralDataRules.exchangeRate('1050')).toThrow(expect.objectContaining({ field: 'exchangeRate' }));
      expect(() => GeneralDataRules.validityDays('7')).toThrow(expect.objectContaining({ field: 'validityDays' }));
      expect(() => GeneralDataRules.notes(5)).toThrow(expect.objectContaining({ field: 'notes' }));
    });

    it('sin notas devuelve null', () => {
      expect(GeneralDataRules.notes(undefined)).toBeNull();
      expect(GeneralDataRules.notes(null)).toBeNull();
    });
  });
});
