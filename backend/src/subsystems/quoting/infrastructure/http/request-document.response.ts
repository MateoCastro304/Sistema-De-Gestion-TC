import type { RequestedDocumentUpload } from '../../core/application/use-cases/quote-request/request-document-upload.use-case';
import type { RequestDocument } from '../../core/domain/ports/request-documents.port';

/** Recurso archivo (contrato §3.15). */
export type RequestDocumentResponseBody = Omit<RequestDocument, 'requestId'>;

export class RequestDocumentResponse {
  static from(document: RequestDocument): RequestDocumentResponseBody {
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
      partId: document.partId,
    };
  }
}

export type DocumentUploadResponseBody = {
  file: RequestDocumentResponseBody;
  upload: { method: 'PUT'; url: string; headers: Record<string, string>; expiresAt: string };
};

export class DocumentUploadResponse {
  static from({ document, upload }: RequestedDocumentUpload): DocumentUploadResponseBody {
    return {
      file: RequestDocumentResponse.from(document),
      upload: {
        method: 'PUT',
        url: upload.url,
        headers: upload.headers,
        expiresAt: upload.expiresAt.toISOString(),
      },
    };
  }
}
