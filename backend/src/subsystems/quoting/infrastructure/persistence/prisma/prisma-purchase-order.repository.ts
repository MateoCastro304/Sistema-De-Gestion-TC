import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import type { Quotation } from '../../../core/domain/entities/quotation.entity';
import { PurchaseOrderRepository, StoredPurchaseOrder } from '../../../core/domain/ports/purchase-order.repository';
import { PurchaseOrder } from '../../../core/domain/value-objects/purchase-order.vo';

const day = (value: Date): string => value.toISOString().slice(0, 10);

@Injectable()
export class PrismaPurchaseOrderRepository implements PurchaseOrderRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async add(stored: StoredPurchaseOrder): Promise<void> {
    const { order } = stored;
    await this.clients.current().purchaseOrder.create({
      data: {
        quoteId: stored.quotationId,
        type: order.getType(),
        number: order.getNumber(),
        date: new Date(`${order.getDate()}T00:00:00.000Z`),
        documentFileId: order.getDocumentId(),
        notes: order.getNotes(),
        registeredByUserId: stored.registeredByUserId,
        registeredAt: stored.registeredAt,
      },
    });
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
    if (!row) {
      return null;
    }
    return {
      quotationId,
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
