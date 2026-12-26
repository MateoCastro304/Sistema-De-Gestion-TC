import type { RequestedPurchaseOrderDocument } from '../../core/application/use-cases/quote/request-purchase-order-document.use-case';
import type { PurchaseOrderDocument } from '../../core/domain/ports/purchase-order-documents.port';

/** Recurso archivo (contrato §3.15) de un documento de orden de compra: no pertenece a una pieza. */
export type PurchaseOrderDocumentResponseBody = Omit<PurchaseOrderDocument, 'quotationId'> & { partId: null };

export class PurchaseOrderDocumentResponse {
  static from(document: PurchaseOrderDocument): PurchaseOrderDocumentResponseBody {
    return {
      id: document.id,
      type: document.type,
      category: document.category,
      fileName: document.fileName,
      extension: document.extension,
      sizeBytes: document.sizeBytes,
      status: document.status,
      thumbnailUrl: document.thumbnailUrl,
      hasPrintable: document.hasPrintable,
      partId: null,
    };
  }
}

export type PurchaseOrderDocumentUploadResponseBody = {
  file: PurchaseOrderDocumentResponseBody;
  upload: { method: 'PUT'; url: string; headers: Record<string, string>; expiresAt: string };
};

export class PurchaseOrderDocumentUploadResponse {
  static from({ document, upload }: RequestedPurchaseOrderDocument): PurchaseOrderDocumentUploadResponseBody {
    return {
      file: PurchaseOrderDocumentResponse.from(document),
      upload: {
        method: 'PUT',
        url: upload.url,
        headers: upload.headers,
        expiresAt: upload.expiresAt.toISOString(),
      },
    };
  }
}
