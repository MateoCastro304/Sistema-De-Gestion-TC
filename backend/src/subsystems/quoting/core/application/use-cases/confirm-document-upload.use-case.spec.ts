import { InMemoryQuoteRequestRepository } from '../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { QuoteRequestNotFound } from '../../domain/errors/quote-request-not-found.error';
import { ConfirmDocumentUpload } from './confirm-document-upload.use-case';
import { FakeRequestDocuments, storedRequest } from './test-support/quoting-fakes';

describe('ConfirmDocumentUpload', () => {
  let useCase: ConfirmDocumentUpload;

  beforeEach(() => {
    const requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    useCase = new ConfirmDocumentUpload(requests, new FakeRequestDocuments());
  });

  it('confirma el documento de una solicitud existente', async () => {
    await expect(useCase.execute({ requestId: 1, documentId: 'a' })).resolves.toMatchObject({ id: 'a', requestId: 1 });
  });

  it('rechaza una solicitud inexistente', async () => {
    await expect(useCase.execute({ requestId: 9, documentId: 'a' })).rejects.toThrow(QuoteRequestNotFound);
  });
});
