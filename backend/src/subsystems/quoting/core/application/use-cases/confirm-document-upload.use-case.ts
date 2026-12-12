import { Injectable } from '@nestjs/common';
import { QuoteRequestNotFound } from '../../domain/errors/quote-request-not-found.error';
import { QuoteRequestRepository } from '../../domain/ports/quote-request.repository';
import { RequestDocument, RequestDocuments } from '../../domain/ports/request-documents.port';

export type ConfirmDocumentUploadInput = {
  requestId: number;
  documentId: string;
};

/** Confirma que el documento se subió: desde ahí aparece en la solicitud. */
@Injectable()
export class ConfirmDocumentUpload {
  constructor(
    private readonly requests: QuoteRequestRepository,
    private readonly documents: RequestDocuments,
  ) {}

  async execute(input: ConfirmDocumentUploadInput): Promise<RequestDocument> {
    if (!(await this.requests.findById(input.requestId))) {
      throw new QuoteRequestNotFound();
    }
    return this.documents.confirm(input.requestId, input.documentId);
  }
}
