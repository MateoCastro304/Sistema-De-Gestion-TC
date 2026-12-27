import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import type { Quotation } from '../../../core/domain/entities/quotation.entity';
import { PurchaseOrderRepository, StoredPurchaseOrder } from '../../../core/domain/ports/purchase-order.repository';
import { PurchaseOrderPrismaMapper } from './purchase-order-prisma.mapper';

@Injectable()
export class PrismaPurchaseOrderRepository implements PurchaseOrderRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async add(stored: StoredPurchaseOrder): Promise<void> {
    await this.clients.current().purchaseOrder.create({ data: PurchaseOrderPrismaMapper.toCreateData(stored) });
  }

  // Tiene que correr dentro de la transacción del caso de uso: los precios y la orden se guardan juntos.
  async saveAgreedPrices(quotation: Quotation): Promise<void> {
    const client = this.clients.current();
    for (const item of quotation.getItems()) {
      const price = item.getAgreedUnitPrice();
      if (price !== null) {
        await client.quoteItem.update({ where: { id: item.getId() as number }, data: { agreedUnitPrice: price } });
      }
    }
  }

  async findByQuotationId(quotationId: number): Promise<StoredPurchaseOrder | null> {
    const row = await this.clients.current().purchaseOrder.findUnique({ where: { quoteId: quotationId } });
    return row ? PurchaseOrderPrismaMapper.toStored(row) : null;
  }

  async findDocumentIdsInUse(documentIds: string[]): Promise<string[]> {
    const rows = await this.clients.current().purchaseOrder.findMany({
      where: { documentFileId: { in: documentIds } },
      select: { documentFileId: true },
    });
    return rows.flatMap((row) => (row.documentFileId === null ? [] : [row.documentFileId]));
  }
}
