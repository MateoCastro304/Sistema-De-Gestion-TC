import { Prisma } from '../../../../../generated/prisma/client';
import type { StoredPurchaseOrder } from '../../../core/domain/ports/purchase-order.repository';
import { PurchaseOrder } from '../../../core/domain/value-objects/purchase-order.vo';

export type PurchaseOrderRow = Prisma.PurchaseOrderGetPayload<object>;

const day = (value: Date): string => value.toISOString().slice(0, 10);

export class PurchaseOrderPrismaMapper {
  static toCreateData(stored: StoredPurchaseOrder): Prisma.PurchaseOrderUncheckedCreateInput {
    const { order } = stored;
    return {
      quoteId: stored.quotationId,
      type: order.getType(),
      number: order.getNumber(),
      date: new Date(`${order.getDate()}T00:00:00.000Z`),
      documentFileId: order.getDocumentId(),
      notes: order.getNotes(),
      registeredByUserId: stored.registeredByUserId,
      registeredAt: stored.registeredAt,
    };
  }

  static toStored(row: PurchaseOrderRow): StoredPurchaseOrder {
    return {
      quotationId: row.quoteId,
      order: PurchaseOrder.reconstruct({
        type: row.type,
        number: row.number,
        date: day(row.date),
        documentId: row.documentFileId,
        notes: row.notes,
      }),
      registeredByUserId: row.registeredByUserId,
      registeredAt: row.registeredAt,
    };
  }
}
