import { Injectable } from '@nestjs/common';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { QuoteRequestRepository } from '../../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../../domain/ports/request-documents.port';

export type ConfirmDocumentUploadInput = {
  requestId: number;
  documentId: string;
};

/**
 * Confirma que el documento se subió: desde ahí aparece en la solicitud. Con la solicitud cerrada se rechaza igual
 * que el alta (DD-11) y no se descarta nada: el registro y el original quedan como estaban.
 */
@Injectable()
export class ConfirmDocumentUpload {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly documents: RequestDocuments,
  ) {}

  async execute(input: ConfirmDocumentUploadInput): Promise<RequestDocument> {
    const request = await this.requests.findById(input.requestId);
    if (!request) {
      throw new QuoteRequestNotFound();
    }
    // El 404 del archivo va antes que el 409 de la solicitud cerrada.
    await this.documents.ensureBelongs(input.requestId, input.documentId);
    request.ensureAcceptsDocuments();
    return this.documents.confirm(input.requestId, input.documentId);
  }
}
