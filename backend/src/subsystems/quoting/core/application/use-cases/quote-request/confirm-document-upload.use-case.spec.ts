import { InMemoryQuoteRequestRepository } from '../../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import type { QuoteRequestStatus } from '../../../domain/entities/quote-request.entity';
import { QuoteRequestClosed } from '../../../domain/errors/quote-request-closed.error';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { ConfirmDocumentUpload } from './confirm-document-upload.use-case';
import { FakeRequestDocuments, ForeignDocument, storedRequest } from '../test-support/quoting-fakes';

describe('ConfirmDocumentUpload', () => {
  let requests: InMemoryQuoteRequestRepository;
  let documents: FakeRequestDocuments;
  let useCase: ConfirmDocumentUpload;

  beforeEach(() => {
    requests = new InMemoryQuoteRequestRepository();
    requests.seed(storedRequest(1));
    documents = new FakeRequestDocuments();
    useCase = new ConfirmDocumentUpload(requests, documents);
  });

  it('confirma el documento de una solicitud existente', async () => {
    await expect(useCase.execute({ requestId: 1, documentId: 'a' })).resolves.toMatchObject({ id: 'a', requestId: 1 });
  });

  it('rechaza una solicitud inexistente', async () => {
    await expect(useCase.execute({ requestId: 9, documentId: 'a' })).rejects.toThrow(QuoteRequestNotFound);
  });

  it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])(
    'rechaza una solicitud %s sin confirmar nada',
    async (status) => {
      requests.seed(storedRequest(2, status));
      const confirm = jest.spyOn(documents, 'confirm');

      await expect(useCase.execute({ requestId: 2, documentId: 'a' })).rejects.toThrow(QuoteRequestClosed);
      expect(confirm).not.toHaveBeenCalled();
    },
  );

  it('el archivo que no es de la solicitud se rechaza antes que la solicitud cerrada', async () => {
    requests.seed(storedRequest(2, 'CONCLUDED'));
    documents.foreign.add('ajeno');

    await expect(useCase.execute({ requestId: 2, documentId: 'ajeno' })).rejects.toThrow(ForeignDocument);
  });
});
