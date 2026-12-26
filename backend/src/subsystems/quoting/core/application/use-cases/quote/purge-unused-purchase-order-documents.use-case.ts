import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { PurchaseOrderDocuments } from '../../../domain/ports/purchase-order-documents.port';
import { PurchaseOrderRepository } from '../../../domain/ports/purchase-order.repository';
import { PurchaseOrderDocumentPolicy } from '../../../domain/purchase-order-document-policy';

/**
 * Elimina los documentos de orden de compra confirmados hace 24 horas o más que ninguna orden usa (D-109): el ERP los
 * subió y no llegó a registrar la orden. Solo `quoting` sabe cuáles se usan; el borrado lo hace `files`.
 */
@Injectable()
export class PurgeUnusedPurchaseOrderDocuments {
  constructor(
    private readonly documents: PurchaseOrderDocuments,
    private readonly orders: PurchaseOrderRepository,
    private readonly clock: ClockPort,
  ) {}

  execute(): Promise<{ purged: number; failed: number }> {
    return this.documents.purgeUnused(PurchaseOrderDocumentPolicy.unusedUpTo(this.clock.now()), (documentIds) =>
      this.orders.findDocumentIdsInUse(documentIds),
    );
  }
}
