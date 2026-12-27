import { InMemoryQuoteRequestRepository } from '../../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import type { QuoteRequestStatus } from '../../../domain/entities/quote-request.entity';
import { InvalidDocument } from '../../../domain/errors/invalid-document.error';
import { QuoteRequestClosed } from '../../../domain/errors/quote-request-closed.error';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { RequestDocumentUpload, RequestDocumentUploadInput } from './request-document-upload.use-case';
import { FakeRequestDocuments, storedRequest } from '../test-support/quoting-fakes';

const input = (overrides: Partial<RequestDocumentUploadInput> = {}): RequestDocumentUploadInput => ({
  requestId: 1,
  type: 'REQUEST_PDF',
  fileName: 'pedido.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
  uploadedByUserId: 4,
  ...overrides,
});

describe('RequestDocumentUpload', () => {
  let requests: InMemoryQuoteRequestRepository;
  let documents: FakeRequestDocuments;
  let useCase: RequestDocumentUpload;

  beforeEach(() => {
    requests = new InMemoryQuoteRequestRepository();
    documents = new FakeRequestDocuments();
    useCase = new RequestDocumentUpload(requests, documents);
  });

  const withRequest = (status: QuoteRequestStatus) => requests.seed(storedRequest(1, status));

  it.each<QuoteRequestStatus>(['PENDING', 'IN_QUOTATION'])('admite una solicitud en %s', async (status) => {
    withRequest(status);

    await expect(useCase.execute(input())).resolves.toMatchObject({ document: { requestId: 1 } });
  });

  it('registra el nombre recortado, la extensión y si el grupo admite uno solo', async () => {
    withRequest('PENDING');

    await useCase.execute(input({ fileName: ' Pedido.PDF ' }));
    await useCase.execute(input({ type: 'DRAWING' }));

    expect(documents.registered.map((d) => [d.fileName, d.extension, d.exclusive])).toEqual([
      ['Pedido.PDF', 'pdf', true],
      ['pedido.pdf', 'pdf', false],
    ]);
  });

  it('el mimeType es informativo: lo que se valida es la extensión', async () => {
    withRequest('PENDING');

    await useCase.execute(input({ type: 'DRAWING', fileName: 'plano.dwg', mimeType: 'text/plain' }));

    expect(documents.registered.map((d) => [d.fileName, d.extension])).toEqual([['plano.dwg', 'dwg']]);
  });

  it('rechaza un segundo PDF de la solicitud en `type`', async () => {
    withRequest('PENDING');
    documents.occupied = true;

    await expect(useCase.execute(input())).rejects.toMatchObject({ details: [{ field: 'type' }] });
  });

  it.each<QuoteRequestStatus>(['CONCLUDED', 'DISMISSED'])('rechaza una solicitud %s', async (status) => {
    withRequest(status);

    await expect(useCase.execute(input())).rejects.toThrow(QuoteRequestClosed);
    expect(documents.registered).toEqual([]);
  });

  it('en una solicitud cerrada con el PDF ocupado gana el 409', async () => {
    withRequest('CONCLUDED');
    documents.occupied = true;

    await expect(useCase.execute(input())).rejects.toThrow(QuoteRequestClosed);
  });

  it('informa el archivo inválido antes que la solicitud cerrada o inexistente', async () => {
    withRequest('CONCLUDED');

    await expect(useCase.execute(input({ fileName: 'a.doc' }))).rejects.toThrow(InvalidDocument);
    await expect(useCase.execute(input({ requestId: 9, fileName: 'a.doc' }))).rejects.toThrow(InvalidDocument);
  });

  it('con una solicitud inexistente gana el 404 aunque el PDF esté ocupado', async () => {
    documents.occupied = true;

    await expect(useCase.execute(input({ requestId: 9 }))).rejects.toThrow(QuoteRequestNotFound);
  });
});
