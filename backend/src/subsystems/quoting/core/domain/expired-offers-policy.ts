import type { QuoteRequestStatus } from './entities/quote-request.entity';

/** Lo que la política necesita saber de una cotización de la solicitud. */
export type OfferSnapshot = {
  status: string;
  /** Vencimiento de la oferta (`AAAA-MM-DD`); `null` hasta que se emite. */
  expiresAt: string | null;
};

/**
 * Aviso «Ofertas vencidas» de una solicitud (CU-67, escenario 19): la solicitud está en cotización y **todas** sus
 * cotizaciones vencieron, sin esperar días de gracia (decisión del Product Owner, que reemplaza el umbral de D-100).
 *
 * Una cotización vencida es una `EXPIRED` o una `QUOTED` cuyo `expiresAt` ya pasó: hasta que corre el control diario
 * (CU-22) la segunda sigue figurando como `QUOTED`, y se trata como vencida (D-117). La oferta vale hasta el día de
 * su `expiresAt` inclusive.
 */
export class ExpiredOffersPolicy {
  static applies(requestStatus: QuoteRequestStatus, offers: readonly OfferSnapshot[], today: string): boolean {
    if (requestStatus !== 'IN_QUOTATION' || offers.length === 0) {
      return false;
    }
    return offers.every((offer) => ExpiredOffersPolicy.isExpired(offer, today));
  }

  private static isExpired({ status, expiresAt }: OfferSnapshot, today: string): boolean {
    if (status === 'EXPIRED') {
      return true;
    }
    return status === 'QUOTED' && expiresAt !== null && expiresAt < today;
  }
}
