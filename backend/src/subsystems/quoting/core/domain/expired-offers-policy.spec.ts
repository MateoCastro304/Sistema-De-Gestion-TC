import { ExpiredOffersPolicy, OfferSnapshot } from './expired-offers-policy';

const TODAY = '2026-11-16';

const expired = (): OfferSnapshot => ({ status: 'EXPIRED', expiresAt: '2026-11-10' });
const quoted = (expiresAt: string | null): OfferSnapshot => ({ status: 'QUOTED', expiresAt });
const draft = (): OfferSnapshot => ({ status: 'DRAFT', expiresAt: null });

describe('ExpiredOffersPolicy', () => {
  describe('solicitud en cotización con todas las ofertas vencidas', () => {
    it('avisa si todas están en EXPIRED', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [expired(), expired()], TODAY)).toBe(true);
    });

    it('avisa aunque hayan vencido ayer: no hay días de gracia', () => {
      const yesterday: OfferSnapshot = { status: 'EXPIRED', expiresAt: '2026-11-15' };

      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [yesterday], TODAY)).toBe(true);
    });

    it('trata como vencida una QUOTED con vencimiento pasado que el control diario no actualizó (D-117)', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [quoted('2026-11-15')], TODAY)).toBe(true);
    });

    it('combina EXPIRED y QUOTED con vencimiento pasado', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [expired(), quoted('2026-11-01')], TODAY)).toBe(true);
    });
  });

  describe('no avisa', () => {
    it('con una QUOTED vigente', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [expired(), quoted('2026-11-20')], TODAY)).toBe(false);
    });

    it('con una QUOTED que vence hoy: la oferta vale todo el día', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [quoted(TODAY)], TODAY)).toBe(false);
    });

    it('con una cotización en borrador', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [expired(), draft()], TODAY)).toBe(false);
    });

    it('con una QUOTED vencida y un borrador', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [quoted('2026-11-01'), draft()], TODAY)).toBe(false);
    });

    it.each(['AWARDED', 'PARTIALLY_AWARDED'])('con una cotización %s', (status) => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [expired(), { status, expiresAt: '2026-11-01' }], TODAY)).toBe(
        false,
      );
    });

    it('con una QUOTED sin vencimiento', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [quoted(null)], TODAY)).toBe(false);
    });

    it('sin cotizaciones', () => {
      expect(ExpiredOffersPolicy.applies('IN_QUOTATION', [], TODAY)).toBe(false);
    });

    it.each(['PENDING', 'CONCLUDED', 'DISMISSED'] as const)('si la solicitud está %s', (status) => {
      expect(ExpiredOffersPolicy.applies(status, [expired()], TODAY)).toBe(false);
    });
  });
});
