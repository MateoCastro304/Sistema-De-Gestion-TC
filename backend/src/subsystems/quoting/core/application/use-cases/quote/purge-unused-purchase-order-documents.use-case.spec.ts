import { FakeClock, purchaseOrderDocument } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { PurchaseOrder } from '../../../domain/value-objects/purchase-order.vo';
import { PurgeUnusedPurchaseOrderDocuments } from './purge-unused-purchase-order-documents.use-case';

describe('PurgeUnusedPurchaseOrderDocuments', () => {
  const TODAY = '2026-12-14';

  it('pide limpiar lo confirmado hace 24 horas o más y deja los documentos que usa una orden', async () => {
    const world = new QuotingWorld();
    const clock = new FakeClock(TODAY);
    const used = purchaseOrderDocument({ id: 'usado', quotationId: 1 });
    world.purchaseOrderDocuments.confirmed = [used, purchaseOrderDocument({ id: 'sin-usar', quotationId: 1 })];
    await world.purchaseOrders.add({
      quotationId: 1,
      order: PurchaseOrder.reconstruct({
        type: 'FORMAL',
        number: '4587',
        date: TODAY,
        documentId: used.id,
        notes: null,
      }),
      registeredByUserId: 7,
      registeredAt: clock.now(),
    });
    const useCase = new PurgeUnusedPurchaseOrderDocuments(world.purchaseOrderDocuments, world.purchaseOrders, clock);

    await expect(useCase.execute()).resolves.toEqual({ purged: 1, failed: 0 });

    expect(world.purchaseOrderDocuments.confirmed).toEqual([used]);
    expect(world.purchaseOrderDocuments.purgeCutoffs).toEqual([new Date(clock.now().getTime() - 24 * 3600 * 1000)]);
  });
});
