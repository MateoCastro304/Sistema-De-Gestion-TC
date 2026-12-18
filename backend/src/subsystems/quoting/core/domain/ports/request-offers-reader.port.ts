import type { OfferSnapshot } from '../expired-offers-policy';

export type RequestOffer = OfferSnapshot & { requestId: number };

export abstract class RequestOffersReader {
  abstract ofRequests(requestIds: number[]): Promise<RequestOffer[]>;
}
