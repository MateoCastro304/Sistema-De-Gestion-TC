import { QuotationListResult } from '../../../core/application/use-cases/quote/list-quotations.use-case';

/** De la lista de cotizaciones al recurso del contrato (§3.12). Los ids de fábrica y encargado viajan como texto (D-79). */
export class QuotationListResponse {
  static from(result: QuotationListResult) {
    return {
      items: result.items.map((item) => ({
        id: item.id,
        code: item.code,
        status: item.status,
        request: item.request,
        manager: {
          factoryId: String(item.manager.factoryId),
          id: String(item.manager.id),
          firstName: item.manager.firstName,
          lastName: item.manager.lastName,
        },
        factory: { id: String(item.factory.id), legalName: item.factory.legalName, code: item.factory.code },
        responsible: item.responsible,
        currency: item.currency,
        itemCount: item.itemCount,
        finalPrice: item.finalPrice,
        expiresAt: item.expiresAt,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
