import { Injectable } from '@nestjs/common';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { PurchaseOrderDocument, PurchaseOrderDocuments } from '../../../domain/ports/purchase-order-documents.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

export type ConfirmPurchaseOrderDocumentInput = {
  quotationId: number;
  documentId: string;
};

/** Confirma que el documento de la orden de compra se subió: desde ahí una orden lo puede usar (CU-23). */
@Injectable()
export class ConfirmPurchaseOrderDocument {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly documents: PurchaseOrderDocuments,
  ) {}

  async execute(input: ConfirmPurchaseOrderDocumentInput): Promise<PurchaseOrderDocument> {
    if (!(await this.quotations.findById(input.quotationId))) {
      throw new QuotationNotFound(input.quotationId);
    }
    return this.documents.confirm(input.quotationId, input.documentId);
  }
}
