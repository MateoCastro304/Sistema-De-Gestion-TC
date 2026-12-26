import { Injectable } from '@nestjs/common';
import { DocumentPolicy } from '../../../domain/document-policy';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { DocumentUploadTicket, RequestDocument, RequestDocuments } from '../../../domain/ports/request-documents.port';
import type { DocumentType } from '../../../domain/value-objects/document-type';

export type RequestDocumentUploadInput = {
  requestId: number;
  type: DocumentType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByUserId: number;
};

export type RequestedDocumentUpload = {
  document: RequestDocument;
  upload: DocumentUploadTicket;
};

/**
 * Registra un documento de la solicitud y entrega la URL para subirlo. Valida en
 * este orden: el archivo, que la solicitud exista, que no esté cerrada y que el
 * grupo tenga lugar.
 */
@Injectable()
export class RequestDocumentUpload {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly documents: RequestDocuments,
  ) {}

  async execute(input: RequestDocumentUploadInput): Promise<RequestedDocumentUpload> {
    const fileName = input.fileName.trim();
    const { extension } = DocumentPolicy.validate({ type: input.type, fileName, sizeBytes: input.sizeBytes });

    const request = await this.requests.findById(input.requestId);
    if (!request) {
      throw new QuoteRequestNotFound();
    }
    request.ensureAcceptsDocuments();

    const registration = await this.documents.register({
      ...input,
      fileName,
      extension,
      exclusive: DocumentPolicy.isSingle(input.type),
    });
    if (registration.outcome === 'SLOT_OCCUPIED') {
      throw DocumentPolicy.occupiedSlot();
    }
    return { document: registration.document, upload: registration.upload };
  }
}
