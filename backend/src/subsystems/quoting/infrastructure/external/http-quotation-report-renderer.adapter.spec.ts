import { Logger } from '@nestjs/common';
import { ReportGenerationFailed } from '../../core/domain/errors/report-generation-failed.error';
import type { QuotationReport } from '../../core/domain/value-objects/quotation-report.vo';
import { HttpQuotationReportRendererAdapter } from './http-quotation-report-renderer.adapter';

const report = {
  number: 'COT-1-1',
  date: '2026-11-20',
  expiresAt: '2026-12-01',
} as unknown as QuotationReport;

describe('HttpQuotationReportRendererAdapter', () => {
  const adapter = (fetchFn: typeof fetch, url: string | undefined = 'http://converter:8090/') =>
    new HttpQuotationReportRendererAdapter({ url, timeoutMs: 1000 }, fetchFn);

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('manda el informe con sus fechas sin convertirlas y devuelve el tamaño', async () => {
    const fetchFn = jest.fn().mockResolvedValue(new Response(JSON.stringify({ sizeBytes: 2048 })));

    await expect(adapter(fetchFn).render(report, 'http://storage/put')).resolves.toEqual({ sizeBytes: 2048 });

    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://converter:8090/generate-quotation-report');
    expect(JSON.parse(init.body as string)).toEqual({
      report: { number: 'COT-1-1', date: '2026-11-20', expiresAt: '2026-12-01' },
      uploadUrl: 'http://storage/put',
    });
  });

  it.each([
    ['responde un error', () => Promise.resolve(new Response('{}', { status: 500 }))],
    ['no responde JSON', () => Promise.resolve(new Response('nada'))],
    ['responde sin tamaño', () => Promise.resolve(new Response('{}'))],
    ['no está', () => Promise.reject(new TypeError('fetch failed'))],
  ])('falla si el conversor %s', async (_case, answer) => {
    await expect(adapter(jest.fn(answer)).render(report, 'http://storage/put')).rejects.toThrow(ReportGenerationFailed);
  });

  it('falla sin conversor configurado, sin llamar a nadie', async () => {
    const fetchFn = jest.fn();

    await expect(adapter(fetchFn, '').render(report, 'http://storage/put')).rejects.toThrow(ReportGenerationFailed);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
