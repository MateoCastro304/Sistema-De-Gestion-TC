import { PartQuotationGroup } from '../../../core/application/use-cases/quote-item/get-part-quotation-history.use-case';

/** Del historial de una pieza a la respuesta del contrato (§3.13): los grupos ya traen sus campos. Sin paginar. */
export class PartQuotationHistoryResponse {
  static of(groups: PartQuotationGroup[]) {
    return { items: groups };
  }
}
