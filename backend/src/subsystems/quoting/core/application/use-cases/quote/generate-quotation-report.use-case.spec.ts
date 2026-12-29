import { Logger } from '@nestjs/common';
import { InMemoryTransactionManager } from '../../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import {
  FakeQuotationReportRenderer,
  FakeReportFiles,
  InMemoryQuoteDocumentRepository,
} from '../../../../infrastructure/persistence/in-memory/in-memory-report.fakes';
import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationStatus } from '../../../domain/entities/quotation.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotIssued } from '../../../domain/errors/quotation-not-issued.error';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';
import { ReportGenerationFailed } from '../../../domain/errors/report-generation-failed.error';
import { GenerateQuotationReport, GenerateQuotationReportInput } from './generate-quotation-report.use-case';
import { GetQuotationDetail } from './get-quotation-detail.use-case';

describe('GenerateQuotationReport', () => {
  let world: QuotingWorld;
  let renderer: FakeQuotationReportRenderer;
  let files: FakeReportFiles;
  let documents: InMemoryQuoteDocumentRepository;
  let transactions: InMemoryTransactionManager;
  let useCase: GenerateQuotationReport;

  const input = (overrides: Partial<GenerateQuotationReportInput> = {}): GenerateQuotationReportInput => ({
    quotationId: QUOTATION_ID,
    userId: 5,
    discounts: 'ITEMIZED',
    ...overrides,
  });

  /** Una cotización con un ítem, con el encabezado de una emitida. */
  const quotation = (status: QuotationStatus = 'QUOTED') => {
    const read = world.headers.read.bind(world.headers);
    jest.spyOn(world.headers, 'read').mockImplementation(async (id) => ({
      ...(await read(id)),
      status,
      quotedAt: '2026-12-01',
      expiresAt: '2026-12-15',
    }));
    return world.quotation({ status, items: 1 });
  };

  beforeEach(() => {
    world = new QuotingWorld();
    renderer = new FakeQuotationReportRenderer();
    files = new FakeReportFiles();
    documents = new InMemoryQuoteDocumentRepository();
    transactions = new InMemoryTransactionManager();
    const detail = new GetQuotationDetail(
      world.quotations,
      world.headers,
      world.parts,
      world.catalog,
      world.documents,
      world.requesters,
      world.staff,
      world.clock,
      world.purchaseOrders,
      world.purchaseOrderDocuments,
      world.itemWorkOrders,
      world.quotationHistory,
    );
    useCase = new GenerateQuotationReport(
      world.quotations,
      detail,
      renderer,
      files,
      documents,
      transactions,
      world.clock,
    );
  });

  it('genera el PDF, lo registra con sus opciones y devuelve la URL por una hora', async () => {
    quotation();

    const generated = await useCase.execute(input({ components: 'DESCRIPTION' }));

    expect(generated).toEqual({
      fileName: 'Cotización COT-1-1 - Tornería Castro.pdf',
      url: 'http://storage/read/reports/1/1.pdf?ttl=3600',
      expiresAt: new Date('2026-12-04T13:00:00.000Z'),
    });
    expect(renderer.rendered[0].uploadUrl).toBe('http://storage/upload/reports/1/1.pdf');
    expect(files.registered).toEqual([
      {
        quotationId: QUOTATION_ID,
        storageKey: 'reports/1/1.pdf',
        fileName: generated.fileName,
        sizeBytes: 2048,
        uploadedByUserId: 5,
      },
    ]);
    expect(documents.documents).toEqual([
      {
        quotationId: QUOTATION_ID,
        fileId: 'file-1',
        components: 'DESCRIPTION',
        discounts: 'ITEMIZED',
        generatedByUserId: 5,
        generatedAt: new Date('2026-12-04T12:00:00.000Z'),
      },
    ]);
    expect(transactions.runs).toBe(1);
  });

  it.each<QuotationStatus>(['QUOTED', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'])(
    'admite una cotización %s',
    async (status) => {
      quotation(status);

      await expect(useCase.execute(input())).resolves.toHaveProperty('url');
    },
  );

  it('no guarda la elección: cada pedido trae la suya y genera un PDF nuevo', async () => {
    quotation();

    const first = await useCase.execute(input({ discounts: 'INCLUDED' }));
    const second = await useCase.execute(input());

    expect(second.url).not.toBe(first.url);
    expect(documents.documents.map((document) => document.discounts)).toEqual(['INCLUDED', 'ITEMIZED']);
    await expect(useCase.execute(input({ discounts: undefined }))).rejects.toThrow(QuotingValidationError);
  });

  it('arma el informe con la cotización como está al pedirlo', async () => {
    quotation();
    await useCase.execute(input());
    const current = world.quotation({ status: 'QUOTED', items: 2 });

    await useCase.execute(input());

    expect(renderer.rendered[1].report.items).toHaveLength(2);
    expect(renderer.rendered[1].report.finalPrice).toBe(current.totals().finalPrice);
  });

  it('no cambia la cotización ni escribe en su historial', async () => {
    const stored = quotation();

    await useCase.execute(input());

    await expect(world.quotations.findById(QUOTATION_ID)).resolves.toEqual(stored);
    expect(world.quotationHistory.records.size).toBe(0);
  });

  it('rechaza las opciones inválidas antes de buscar la cotización', async () => {
    await expect(useCase.execute(input({ components: 'WITH_PRICE', discounts: 'INCLUDED' }))).rejects.toThrow(
      QuotingValidationError,
    );
  });

  it('rechaza una cotización que no existe', async () => {
    await expect(useCase.execute(input())).rejects.toThrow(QuotationNotFound);
  });

  it('rechaza un borrador sin generar nada', async () => {
    quotation('DRAFT');

    await expect(useCase.execute(input())).rejects.toThrow(QuotationNotIssued);
    expect(renderer.rendered).toEqual([]);
    expect(documents.documents).toEqual([]);
  });

  it('si el PDF no se puede generar no registra nada, y se puede reintentar', async () => {
    quotation();
    renderer.fails = true;

    await expect(useCase.execute(input())).rejects.toThrow(ReportGenerationFailed);
    expect(files.registered).toEqual([]);
    expect(documents.documents).toEqual([]);
    expect(files.discarded).toEqual(['reports/1/1.pdf']);

    renderer.fails = false;
    await expect(useCase.execute(input())).resolves.toHaveProperty('url');
  });

  it('si además no se puede borrar lo subido, informa igual que no se pudo generar', async () => {
    quotation();
    renderer.fails = true;
    jest.spyOn(files, 'discard').mockRejectedValue(new Error('S3 caído'));
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(useCase.execute(input())).rejects.toThrow(ReportGenerationFailed);
  });

  it('si no se puede registrar el informe, borra el PDF subido', async () => {
    quotation();
    documents.fails = true;

    await expect(useCase.execute(input())).rejects.toThrow('No se pudo escribir');
    expect(files.discarded).toEqual(['reports/1/1.pdf']);
  });
});
