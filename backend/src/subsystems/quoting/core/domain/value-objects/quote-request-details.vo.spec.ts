import { InvalidQuoteRequestData } from '../errors/invalid-quote-request-data.error';
import { QuoteRequestDetails, QuoteRequestDetailsInput } from './quote-request-details.vo';

const TODAY = '2026-11-20';

const input = (overrides: Partial<QuoteRequestDetailsInput> = {}): QuoteRequestDetailsInput => ({
  requestDate: TODAY,
  customerReference: '4512',
  description: 'Eje de transmisión',
  ...overrides,
});

const rejectedFields = (candidate: QuoteRequestDetailsInput): string[] => {
  try {
    QuoteRequestDetails.create(candidate, TODAY);
  } catch (error) {
    if (error instanceof InvalidQuoteRequestData) {
      return (error.details ?? []).map((detail) => detail.field);
    }
    throw error;
  }
  return [];
};

describe('QuoteRequestDetails', () => {
  describe('create', () => {
    it('acepta una fecha pasada', () => {
      const details = QuoteRequestDetails.create(input({ requestDate: '2026-01-05' }), TODAY);

      expect(details.getRequestDate()).toBe('2026-01-05');
    });

    it('acepta la fecha de hoy', () => {
      expect(rejectedFields(input({ requestDate: TODAY }))).toEqual([]);
    });

    it('rechaza una fecha futura', () => {
      expect(rejectedFields(input({ requestDate: '2026-11-21' }))).toEqual(['requestDate']);
    });

    it.each(['2026-02-30', '20/11/2026', ''])('rechaza la fecha "%s"', (requestDate) => {
      expect(rejectedFields(input({ requestDate }))).toEqual(['requestDate']);
    });

    it.each([undefined, null, '', '   '])('guarda como null la referencia del cliente %p', (customerReference) => {
      const details = QuoteRequestDetails.create(input({ customerReference }), TODAY);

      expect(details.getCustomerReference()).toBeNull();
    });

    it('recorta los espacios de los textos', () => {
      const details = QuoteRequestDetails.create(input({ customerReference: ' 4512 ', description: ' Eje ' }), TODAY);

      expect([details.getCustomerReference(), details.getDescription()]).toEqual(['4512', 'Eje']);
    });

    it('informa juntos todos los campos inválidos', () => {
      const candidate = input({ requestDate: '2027-01-01', customerReference: 'a'.repeat(61), description: ' ' });

      expect(rejectedFields(candidate)).toEqual(['requestDate', 'customerReference', 'description']);
    });

    it('rechaza una descripción de más de 1000 caracteres', () => {
      expect(rejectedFields(input({ description: 'a'.repeat(1001) }))).toEqual(['description']);
    });
  });

  describe('equals', () => {
    it('compara por valor', () => {
      const details = QuoteRequestDetails.create(input(), TODAY);

      expect(details.equals(QuoteRequestDetails.create(input(), TODAY))).toBe(true);
      expect(details.equals(QuoteRequestDetails.create(input({ description: 'Otra' }), TODAY))).toBe(false);
    });
  });
});
