import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { Quotation, QuotationStatus } from '../../../domain/entities/quotation.entity';
import { InvalidDocument } from '../../../domain/errors/invalid-document.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotQuoted } from '../../../domain/errors/quotation-not-quoted.error';
import {
  RequestPurchaseOrderDocument,
  RequestPurchaseOrderDocumentInput,
} from './request-purchase-order-document.use-case';

describe('RequestPurchaseOrderDocument', () => {
  const TODAY = '2026-12-14';
  let world: QuotingWorld;
  let useCase: RequestPurchaseOrderDocument;

  const given = (status: QuotationStatus = 'QUOTED', expiresAt = TODAY) =>
    world.quotations.seed(
      Quotation.reconstruct({
        id: QUOTATION_ID,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status,
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: [],
        details: aDraftDetails({ quotedAt: '2026-12-04', expiresAt }),
      }),
    );
  const input = (overrides: Partial<RequestPurchaseOrderDocumentInput> = {}): RequestPurchaseOrderDocumentInput => ({
    quotationId: QUOTATION_ID,
    fileName: 'orden.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 184_320,
    uploadedByUserId: 7,
    ...overrides,
  });

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new RequestPurchaseOrderDocument(
      world.quotations,
      world.purchaseOrderDocuments,
      world.headers,
      new FakeClock(TODAY),
    );
  });

  it('registra el documento de una cotizada vigente con el nombre recortado, su extensión y el usuario', async () => {
    given();

    const result = await useCase.execute(input({ fileName: '  Orden.PDF ' }));

    expect(world.purchaseOrderDocuments.registered).toEqual([
      {
        quotationId: QUOTATION_ID,
        fileName: 'Orden.PDF',
        extension: 'pdf',
        mimeType: 'application/pdf',
        sizeBytes: 184_320,
        uploadedByUserId: 7,
      },
    ]);
    expect(result.upload.url).toBe('https://storage.test/doc-1');
  });

  it('el día del vencimiento todavía admite el documento', async () => {
    given('QUOTED', TODAY);

    await expect(useCase.execute(input())).resolves.toBeDefined();
  });

  it('un archivo inválido de una cotización que existe se rechaza como inválido', async () => {
    given();

    await expect(useCase.execute(input({ fileName: 'orden.doc' }))).rejects.toThrow(InvalidDocument);

    expect(world.purchaseOrderDocuments.registered).toEqual([]);
  });

  it('una cotización inexistente se informa antes que el archivo inválido', async () => {
    await expect(useCase.execute(input({ fileName: 'orden.doc' }))).rejects.toThrow(QuotationNotFound);
  });

  it('un archivo inválido se informa antes que el estado de la cotización', async () => {
    given('DRAFT');

    await expect(useCase.execute(input({ fileName: 'orden.doc' }))).rejects.toThrow(InvalidDocument);
  });

  it('una cotización inexistente responde que no existe', async () => {
    await expect(useCase.execute(input())).rejects.toThrow(QuotationNotFound);
  });

  it.each<QuotationStatus>(['DRAFT', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'])(
    'una cotización %s no admite un documento',
    async (status) => {
      given(status);

      await expect(useCase.execute(input())).rejects.toThrow(QuotationNotQuoted);

      expect(world.purchaseOrderDocuments.registered).toEqual([]);
    },
  );

  it('una cotizada con la oferta vencida por fecha no admite un documento', async () => {
    given('QUOTED', '2026-12-11');

    await expect(useCase.execute(input())).rejects.toThrow(
      'La oferta de COT-1-1 venció el 11/12/2026 y no puede adjudicarse. Si el cliente sigue interesado, el Encargado de Cotización puede recotizarla.',
    );
  });
});
