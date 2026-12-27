import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { ConfirmPurchaseOrderDocument } from './confirm-purchase-order-document.use-case';

describe('ConfirmPurchaseOrderDocument', () => {
  let world: QuotingWorld;
  let useCase: ConfirmPurchaseOrderDocument;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new ConfirmPurchaseOrderDocument(world.quotations, world.purchaseOrderDocuments);
  });

  it('confirma el documento de una cotización que existe', async () => {
    world.quotation({ status: 'QUOTED' });

    await expect(useCase.execute({ quotationId: QUOTATION_ID, documentId: 'doc-9' })).resolves.toMatchObject({
      id: 'doc-9',
      quotationId: QUOTATION_ID,
    });
  });

  it('una cotización inexistente responde que no existe', async () => {
    await expect(useCase.execute({ quotationId: 99, documentId: 'doc-9' })).rejects.toThrow(QuotationNotFound);
  });
});
