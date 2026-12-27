import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { ReportGenerationFailed } from '../../../src/subsystems/quoting/core/domain/errors/report-generation-failed.error';
import { QuotationReportRenderer } from '../../../src/subsystems/quoting/core/domain/ports/quotation-report-renderer.port';
import { startTestApp, stopTestApp, getPrisma } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { signInEachRole } from '../../shared/harness/roles';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import { createItemRefs, ItemRefs } from '../../shared/factories/quote-item.factory';
import {
  aQuotationReportBody,
  createReportableQuotation,
  snapshotQuotationReportState,
} from '../../shared/factories/quotation-report.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';

const PDF_SIZE_BYTES = 48213;
/** Una hora después del reloj fijo (`2026-11-20T15:50:00.000Z`). */
const URL_EXPIRES_AT = '2026-11-20T16:50:00.000Z';
const DENIED_ROLES = ['JT', 'ERP', 'ER', 'AT', 'AS'] as const;

/** En lugar del servicio de PDF: "sube" el archivo a la URL que recibe, o falla si la prueba lo pide. */
class FakeReportRenderer implements QuotationReportRenderer {
  calls = 0;
  fails = false;

  constructor(private readonly storage: FakeFileStorage) {}

  render(_report: Parameters<QuotationReportRenderer['render']>[0], uploadUrl: string) {
    this.calls += 1;
    if (this.fails) return Promise.reject(new ReportGenerationFailed());
    this.storage.upload(decodeURIComponent(new URL(uploadUrl).pathname.slice(1)), PDF_SIZE_BYTES);
    return Promise.resolve({ sizeBytes: PDF_SIZE_BYTES });
  }

  reset(): void {
    this.calls = 0;
    this.fails = false;
  }
}

describe('POST /quotations/:quotationId/report', () => {
  const storage = new FakeFileStorage();
  const renderer = new FakeReportRenderer(storage);
  let app: INestApplication;
  let api: Api;
  let denied: Record<string, Api>;
  let refs: ItemRefs;

  beforeAll(async () => {
    app = await startTestApp([
      { provide: FileStoragePort, useValue: storage },
      { provide: QuotationReportRenderer, useValue: renderer },
      CLOCK_OVERRIDE,
    ]);
    api = await signInAs(app, 'EC');
    denied = await signInEachRole(app, DENIED_ROLES);
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
    storage.reset();
    renderer.reset();
    refs = await createItemRefs();
  });

  const issuedQuotation = () => createReportableQuotation({ userId: api.userId, refs });

  const reportFiles = (quoteId: number) =>
    getPrisma().file.findMany({
      where: { entityType: 'QUOTE', entityId: quoteId, documentType: 'QUOTE_DOCUMENT' },
      orderBy: { createdAt: 'asc' },
    });

  /** La foto sin lo que un informe sí agrega (el archivo y su registro). */
  async function snapshotWithoutReports() {
    const { files: _files, quoteDocuments: _quoteDocuments, ...rest } = await snapshotQuotationReportState();
    return rest;
  }

  describe('generación', () => {
    it('devuelve el nombre del PDF y una URL firmada que vence en una hora', async () => {
      const { quote, quoteRequest } = await issuedQuotation();

      const res = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['expiresAt', 'fileName', 'url']);
      const [file] = await reportFiles(quote.id);
      expect(body).toEqual({
        fileName: `Cotización COT-${quoteRequest.number}-1 - Tornería Castro.pdf`,
        url: `https://files.test/${file.s3Key}`,
        expiresAt: URL_EXPIRES_AT,
      });
      expect(storage.signedReads).toContainEqual({ key: file.s3Key, ttlSeconds: 3600 });
      expect(renderer.calls).toBe(1);
    });

    it('guarda un PDF de tipo QUOTE_DOCUMENT por cada informe, asociado a la cotización, sin cambiarla', async () => {
      const { quote } = await issuedQuotation();
      const before = await snapshotWithoutReports();

      const first = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());
      const second = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());

      expectData(first, 200);
      expectData(second, 200);
      const files = await reportFiles(quote.id);
      expect(files).toHaveLength(2);
      for (const file of files) {
        expect(file).toMatchObject({
          mimeType: 'application/pdf',
          extension: 'pdf',
          sizeBytes: BigInt(PDF_SIZE_BYTES),
          uploadedByUserId: api.userId,
        });
      }
      const documents = await getPrisma().quoteDocument.findMany({ where: { quoteId: quote.id } });
      expect(documents.map((document) => document.fileId).sort()).toEqual(files.map((file) => file.id).sort());
      expect(documents.map((document) => document.generatedByUserId)).toEqual([api.userId, api.userId]);
      expect(await snapshotWithoutReports()).toEqual(before);
    });

    it.each([
      ['NONE', 'ITEMIZED'],
      ['NONE', 'INCLUDED'],
      ['DESCRIPTION', 'ITEMIZED'],
      ['DESCRIPTION', 'INCLUDED'],
      ['WITH_PRICE', 'ITEMIZED'],
    ])('acepta components %s con discounts %s', async (components, discounts) => {
      const { quote } = await issuedQuotation();

      const res = await api
        .post(`/quotations/${quote.id}/report`)
        .send(aQuotationReportBody({ components, discounts }));

      const body = expectData(res, 200);
      expect(Object.keys(body).sort()).toEqual(['expiresAt', 'fileName', 'url']);
      expect(await reportFiles(quote.id)).toHaveLength(1);
    });
  });

  describe('validación del pedido', () => {
    it.each([
      [
        'WITH_PRICE con INCLUDED',
        { components: 'WITH_PRICE', discounts: 'INCLUDED' },
        'discounts',
        'Con componentes con precio, los descuentos tienen que ir discriminados',
      ],
      ['sin discounts', { discounts: undefined }, 'discounts', 'Elegí cómo mostrar los descuentos'],
      ['un discounts fuera del enumerado', { discounts: 'HIDDEN' }, 'discounts', 'Elegí una de las opciones'],
      ['un components fuera del enumerado', { components: 'ALL' }, 'components', 'Elegí una de las opciones'],
    ])('responde 400 VALIDATION_ERROR con %s y no genera nada', async (_case, overrides, field, message) => {
      const { quote } = await issuedQuotation();
      const before = await snapshotQuotationReportState();

      const res = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody(overrides));

      expectErrorCode(res, 400, 'Bad Request', 'VALIDATION_ERROR', [{ field, message }]);
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });

    it('responde 400 INVALID_PATH_PARAMETER si quotationId no es un entero', async () => {
      await issuedQuotation();
      const before = await snapshotQuotationReportState();

      const res = await api.post('/quotations/abc/report').send(aQuotationReportBody());

      expectErrorCode(res, 400, 'Bad Request', 'INVALID_PATH_PARAMETER', [
        { field: 'quotationId', message: expect.any(String) },
      ]);
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });
  });

  describe('informe no disponible', () => {
    it('responde 409 QUOTATION_NOT_ISSUED si la cotización está en borrador y no genera nada', async () => {
      const { quote } = await createReportableQuotation({ userId: api.userId, refs, status: 'DRAFT' });
      const before = await snapshotQuotationReportState();

      const res = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());

      expectErrorCode(res, 409, 'Conflict', 'QUOTATION_NOT_ISSUED');
      expect(res.body).not.toHaveProperty('details');
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });

    it('responde 404 QUOTATION_NOT_FOUND si la cotización no existe', async () => {
      const { quote } = await issuedQuotation();
      const before = await snapshotQuotationReportState();

      const res = await api.post(`/quotations/${quote.id + 100000}/report`).send(aQuotationReportBody());

      expectErrorCode(res, 404, 'Not Found', 'QUOTATION_NOT_FOUND');
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });

    it('responde 502 REPORT_GENERATION_FAILED si el PDF no se puede generar y no guarda nada', async () => {
      const { quote } = await issuedQuotation();
      const before = await snapshotQuotationReportState();
      renderer.fails = true;

      const res = await api.post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());

      expectErrorCode(res, 502, 'Bad Gateway', 'REPORT_GENERATION_FAILED');
      expect(res.body).not.toHaveProperty('details');
      expect(renderer.calls).toBe(1);
      expect(await snapshotQuotationReportState()).toEqual(before);
    });
  });

  describe('permisos', () => {
    it.each(DENIED_ROLES)('responde 403 FORBIDDEN al rol %s y no genera nada', async (role) => {
      const { quote } = await issuedQuotation();
      const before = await snapshotQuotationReportState();

      const res = await denied[role].post(`/quotations/${quote.id}/report`).send(aQuotationReportBody());

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });

    it('responde 401 UNAUTHENTICATED sin sesión y no genera nada', async () => {
      const { quote } = await issuedQuotation();
      const before = await snapshotQuotationReportState();

      const res = await request(app.getHttpServer())
        .post(`/quotations/${quote.id}/report`)
        .send(aQuotationReportBody());

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(await snapshotQuotationReportState()).toEqual(before);
      expect(renderer.calls).toBe(0);
    });
  });
});
