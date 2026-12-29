import type { Quotation } from '../entities/quotation.entity';
import type { PurchaseOrder } from '../value-objects/purchase-order.vo';

/** La orden de compra guardada, con quién y cuándo la registró. */
export type StoredPurchaseOrder = {
  quotationId: number;
  order: PurchaseOrder;
  registeredByUserId: number;
  registeredAt: Date;
};

/** Persistencia de la orden de compra y de los precios pactados de los ítems que adjudica. */
export abstract class PurchaseOrderRepository {
  /** Guarda la orden. Una cotización admite una sola (RN33). */
  abstract add(stored: StoredPurchaseOrder): Promise<void>;

  /** Guarda el precio pactado de cada ítem adjudicado de la cotización (RN34). Los demás quedan sin adjudicar. */
  abstract saveAgreedPrices(quotation: Quotation): Promise<void>;

  abstract findByQuotationId(quotationId: number): Promise<StoredPurchaseOrder | null>;

  /** De esos documentos, los que usa alguna orden. */
  abstract findDocumentIdsInUse(documentIds: string[]): Promise<string[]>;
}
