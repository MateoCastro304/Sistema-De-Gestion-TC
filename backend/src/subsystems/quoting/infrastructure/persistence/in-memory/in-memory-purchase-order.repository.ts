import { Quotation } from '../../../core/domain/entities/quotation.entity';
import { PurchaseOrderRepository, StoredPurchaseOrder } from '../../../core/domain/ports/purchase-order.repository';

/** Fake para los tests unitarios: una orden por cotización, como la base. */
export class InMemoryPurchaseOrderRepository extends PurchaseOrderRepository {
  private readonly orders = new Map<number, StoredPurchaseOrder>();
  /** Los precios pactados guardados, por id de ítem. */
  readonly agreedPrices = new Map<number, number>();

  add(stored: StoredPurchaseOrder): Promise<void> {
    if (this.orders.has(stored.quotationId)) {
      return Promise.reject(new Error(`La cotización ${stored.quotationId} ya tiene una orden de compra`));
    }
    this.orders.set(stored.quotationId, stored);
    return Promise.resolve();
  }

  saveAgreedPrices(quotation: Quotation): Promise<void> {
    for (const item of quotation.getItems()) {
      const id = item.getId();
      const price = item.getAgreedUnitPrice();
      if (id !== null && price !== null) {
        this.agreedPrices.set(id, price);
      }
    }
    return Promise.resolve();
  }

  findByQuotationId(quotationId: number): Promise<StoredPurchaseOrder | null> {
    return Promise.resolve(this.orders.get(quotationId) ?? null);
  }

  findDocumentIdsInUse(documentIds: string[]): Promise<string[]> {
    const used = new Set([...this.orders.values()].map((stored) => stored.order.getDocumentId()));
    return Promise.resolve(documentIds.filter((id) => used.has(id)));
  }
}
