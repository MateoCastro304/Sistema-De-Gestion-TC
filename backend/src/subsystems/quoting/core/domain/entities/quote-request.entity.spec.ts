import { QuotationRequestClosed } from '../errors/quotation-request-closed.error';
import { QuoteRequest, QuoteRequestStatus } from './quote-request.entity';

describe('QuoteRequest', () => {
  const aRequest = (status: QuoteRequestStatus) =>
    QuoteRequest.reconstruct({ id: 1, number: 123, status, managerFactoryId: 2 });

  describe('assertOpen()', () => {
    it.each<QuoteRequestStatus>(['PENDING', 'IN_QUOTATION'])('admite cotizaciones nuevas en %s', (status) => {
      expect(() => aRequest(status).assertOpen()).not.toThrow();
    });

    it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])('rechaza cotizaciones nuevas en %s (RN05)', (status) => {
      expect(() => aRequest(status).assertOpen()).toThrow(QuotationRequestClosed);
    });
  });

  describe('openQuotation()', () => {
    it('una solicitud pendiente pasa a estar en cotización (T2)', () => {
      const request = aRequest('PENDING');

      request.openQuotation();

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('una solicitud en cotización sigue en cotización (T3)', () => {
      const request = aRequest('IN_QUOTATION');

      request.openQuotation();

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('una solicitud cerrada no cambia de estado', () => {
      const request = aRequest('CONCLUDED');

      expect(() => request.openQuotation()).toThrow(QuotationRequestClosed);
      expect(request.getStatus()).toBe('CONCLUDED');
    });
  });

  describe('releaseQuotation()', () => {
    it('sin otras cotizaciones, vuelve a pendiente (T4)', () => {
      const request = aRequest('IN_QUOTATION');

      request.releaseQuotation(0);

      expect(request.getStatus()).toBe('PENDING');
    });

    it('con otras cotizaciones, sigue en cotización', () => {
      const request = aRequest('IN_QUOTATION');

      request.releaseQuotation(1);

      expect(request.getStatus()).toBe('IN_QUOTATION');
    });

    it('no toca una solicitud cerrada', () => {
      const request = aRequest('CONCLUDED');

      request.releaseQuotation(0);

      expect(request.getStatus()).toBe('CONCLUDED');
    });
  });

  it('informa su número y la fábrica del encargado', () => {
    const request = aRequest('PENDING');

    expect(request.getNumber()).toBe(123);
    expect(request.getManagerFactoryId()).toBe(2);
  });
});
