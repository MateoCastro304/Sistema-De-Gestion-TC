import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { PurchaseOrderDocumentPolicy } from '../../../domain/purchase-order-document-policy';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { DocumentUploadTicket } from '../../../domain/ports/request-documents.port';
import { PurchaseOrderDocument, PurchaseOrderDocuments } from '../../../domain/ports/purchase-order-documents.port';
import { QuotationHeaderReader } from '../../../domain/ports/quotation-header-reader.port';
import { QuotationRepository } from '../../../domain/ports/quotation.repository';

export type RequestPurchaseOrderDocumentInput = {
  quotationId: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
};

export type RequestedPurchaseOrderDocument = {
  document: PurchaseOrderDocument;
  upload: DocumentUploadTicket;
};

/**
 * Registra el documento de la orden de compra y entrega la URL para subirlo (CU-23, D-109). Valida en este orden: que
 * la cotización exista, el archivo y que la cotización admita una orden (cotizada y con la oferta vigente).
 */
@Injectable()
export class RequestPurchaseOrderDocument {
  constructor(
    private readonly quotations: QuotationRepository,
    private readonly documents: PurchaseOrderDocuments,
    private readonly headers: QuotationHeaderReader,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: RequestPurchaseOrderDocumentInput): Promise<RequestedPurchaseOrderDocument> {
    const quotation = await this.quotations.findById(input.quotationId);
    if (!quotation) {
      throw new QuotationNotFound(input.quotationId);
    }
    const fileName = input.fileName.trim();
    const { extension } = PurchaseOrderDocumentPolicy.validate({ fileName, sizeBytes: input.sizeBytes });
    quotation.assertAwardable(this.clock.today(), (await this.headers.read(input.quotationId)).code);

    return this.documents.register({
      quotationId: input.quotationId,
      fileName,
      extension,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedByUserId: input.uploadedByUserId,
    });
  }
}
