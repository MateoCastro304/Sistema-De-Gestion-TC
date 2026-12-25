import { INestApplication } from '@nestjs/common';

import { ExpireOverdueQuotations } from '../../../src/subsystems/quoting/core/application/use-cases/quote/expire-overdue-quotations.use-case';
import { QuotationStatusName, QuoteRequestStatusName } from '../../shared/factories/quotation.factory';
import { createQuote, createQuoteRequest } from '../../shared/factories/quote-request.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';
import {
  bindFailingRepositories,
  FailingQuotationRepository,
  FailingQuoteRequestRepository,
  failingRepositoriesOverrides,
} from '../../shared/fakes/failing-quoting-repositories.fake';
import { clockOverride, MutableClock } from '../../shared/fakes/mutable-clock.fake';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

type QuoteSeed = { status: QuotationStatusName; expiresAt: string | null };

describe('ExpireOverdueQuotations', () => {
  let app: INestApplication;
  let api: Api;
  const clock = new MutableClock();
  const failingQuotations = new FailingQuotationRepository();
  const failingRequests = new FailingQuoteRequestRepository();

  beforeAll(async () => {
    app = await startTestApp([
      clockOverride(clock),
      ...failingRepositoriesOverrides(failingQuotations, failingRequests),
    ]);
    bindFailingRepositories(app);
    api = await signInAs(app, 'ERP');
  });

  afterAll(async () => {
    await clearAll();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearAll();
    failingQuotations.failingIds.clear();
    failingRequests.failingIds.clear();
  });

  async function clearAll() {
    await getPrisma().quoteRequestStatusChange.deleteMany();
    await clearQuotingTables();
  }

  const run = (day: string) => {
    clock.setToday(day);
    return app.get(ExpireOverdueQuotations).execute();
  };

  /** Una solicitud con las cotizaciones dadas, en orden (`sequence` 1, 2, ...). */
  async function seed(requestStatus: QuoteRequestStatusName, quotes: QuoteSeed[]) {
    const { quoteRequest } = await createQuoteRequest({
      userId: api.userId,
      status: requestStatus,
      lastQuoteSequence: quotes.length,
    });
    const created: Awaited<ReturnType<typeof createQuote>>[] = [];
    for (const [index, quote] of quotes.entries()) {
      created.push(
        await createQuote({
          quoteRequestId: quoteRequest.id,
          sequence: index + 1,
          userId: api.userId,
          status: quote.status,
          expiresAt: quote.expiresAt,
          ...(quote.status === 'DRAFT' ? {} : { quotedAt: '2026-10-15' }),
        }),
      );
    }
    return { quoteRequest, quotes: created };
  }

  async function statusOfQuote(id: number): Promise<string> {
    const quote = await getPrisma().quote.findUniqueOrThrow({ where: { id }, include: { status: true } });
    return quote.status.name;
  }

  async function statusOfRequest(id: number): Promise<string> {
    const request = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id }, include: { status: true } });
    return request.status.name;
  }

  async function quoteHistory(quoteId: number) {
    const rows = await getPrisma().quoteStatusChange.findMany({
      where: { quoteId },
      include: { fromStatus: true, toStatus: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => ({
      from: row.fromStatus?.name ?? null,
      to: row.toStatus.name,
      changedByUserId: row.changedByUserId,
      reason: row.reason,
      changedAt: row.changedAt,
    }));
  }

  async function requestHistory(quoteRequestId: number) {
    const rows = await getPrisma().quoteRequestStatusChange.findMany({
      where: { quoteRequestId },
      include: { fromStatus: true, toStatus: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => ({
      from: row.fromStatus?.name ?? null,
      to: row.toStatus.name,
      changedByUserId: row.changedByUserId,
      reason: row.reason,
      changedAt: row.changedAt,
    }));
  }

  /** Foto de cotizaciones, solicitudes y los dos historiales, para comparar antes y después. */
  async function snapshot() {
    const prisma = getPrisma();
    return {
      quotes: await prisma.quote.findMany({ orderBy: { id: 'asc' } }),
      requests: await prisma.quoteRequest.findMany({ orderBy: { id: 'asc' } }),
      quoteChanges: await prisma.quoteStatusChange.findMany({ orderBy: { id: 'asc' } }),
      requestChanges: await prisma.quoteRequestStatusChange.findMany({ orderBy: { id: 'asc' } }),
    };
  }

  describe('vencimiento por fecha', () => {
    it.each([
      ['el mismo día del vencimiento', 'QUOTED', '2026-12-01', { expired: 0, failed: 0 }],
      ['el día siguiente al vencimiento', 'EXPIRED', '2026-12-02', { expired: 1, failed: 0 }],
    ])('con vencimiento 2026-12-01, la corrida %s deja la cotización %s', async (_name, expected, day, result) => {
      const { quotes } = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);

      const outcome = await run(day);

      expect(outcome).toEqual(result);
      expect(await statusOfQuote(quotes[0].id)).toBe(expected);
      expect(await quoteHistory(quotes[0].id)).toHaveLength(expected === 'EXPIRED' ? 1 : 0);
    });

    it('no cambia borrador, vencida, adjudicada ni parcialmente adjudicada aunque su fecha haya pasado', async () => {
      await seed('IN_QUOTATION', [
        { status: 'DRAFT', expiresAt: '2026-11-01' },
        { status: 'EXPIRED', expiresAt: '2026-11-01' },
        { status: 'AWARDED', expiresAt: '2026-11-01' },
        { status: 'PARTIALLY_AWARDED', expiresAt: '2026-11-01' },
      ]);
      const before = await snapshot();

      const outcome = await run('2026-12-02');

      expect(outcome).toEqual({ expired: 0, failed: 0 });
      expect(await snapshot()).toEqual(before);
    });

    it('vence las tres cotizaciones con vencimiento superado y deja la vigente', async () => {
      const { quotes } = await seed('IN_QUOTATION', [
        { status: 'QUOTED', expiresAt: '2026-11-25' },
        { status: 'QUOTED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
        { status: 'QUOTED', expiresAt: '2026-12-02' },
      ]);

      const outcome = await run('2026-12-02');

      expect(outcome).toEqual({ expired: 3, failed: 0 });
      expect(await Promise.all(quotes.map((quote) => statusOfQuote(quote.id)))).toEqual([
        'EXPIRED',
        'EXPIRED',
        'EXPIRED',
        'QUOTED',
      ]);
    });

    it('marca también las que vencieron en días en que el control no corrió', async () => {
      const { quotes } = await seed('IN_QUOTATION', [
        { status: 'QUOTED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
        { status: 'QUOTED', expiresAt: '2026-12-03' },
      ]);

      const outcome = await run('2026-12-03');

      expect(outcome).toEqual({ expired: 2, failed: 0 });
      expect(await Promise.all(quotes.map((quote) => statusOfQuote(quote.id)))).toEqual([
        'EXPIRED',
        'EXPIRED',
        'QUOTED',
      ]);
    });
  });

  describe('historial', () => {
    it('registra QUOTED a EXPIRED sin usuario y con el instante de la corrida', async () => {
      const { quotes } = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);

      await run('2026-12-02');

      expect(await quoteHistory(quotes[0].id)).toEqual([
        {
          from: 'QUOTED',
          to: 'EXPIRED',
          changedByUserId: null,
          reason: null,
          changedAt: new Date('2026-12-02T03:05:00.000Z'),
        },
      ]);
    });

    it('conserva las entradas previas del historial y solo agrega una', async () => {
      const { quotes } = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);
      const prisma = getPrisma();
      const draft = await prisma.status.findUniqueOrThrow({ where: { scope_name: { scope: 'QUOTE', name: 'DRAFT' } } });
      const quoted = await prisma.status.findUniqueOrThrow({
        where: { scope_name: { scope: 'QUOTE', name: 'QUOTED' } },
      });
      await prisma.quoteStatusChange.create({
        data: {
          quoteId: quotes[0].id,
          fromStatusId: draft.id,
          toStatusId: quoted.id,
          changedByUserId: api.userId,
          changedAt: new Date('2026-11-20T15:50:00.000Z'),
        },
      });
      const previous = await prisma.quoteStatusChange.findMany({ where: { quoteId: quotes[0].id } });

      await run('2026-12-02');

      const after = await prisma.quoteStatusChange.findMany({
        where: { quoteId: quotes[0].id },
        orderBy: { id: 'asc' },
      });
      expect(after).toHaveLength(2);
      expect(after.slice(0, 1)).toEqual(previous);
      expect((await quoteHistory(quotes[0].id)).map((entry) => `${entry.from}>${entry.to}`)).toEqual([
        'DRAFT>QUOTED',
        'QUOTED>EXPIRED',
      ]);
    });
  });

  describe('cierre de la solicitud', () => {
    it('concluye la solicitud, con historial de sistema, si queda todo en estado final y una adjudicada', async () => {
      const { quoteRequest } = await seed('IN_QUOTATION', [
        { status: 'PARTIALLY_AWARDED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
      ]);

      await run('2026-12-02');

      expect(await statusOfRequest(quoteRequest.id)).toBe('CONCLUDED');
      expect(await requestHistory(quoteRequest.id)).toEqual([
        {
          from: 'IN_QUOTATION',
          to: 'CONCLUDED',
          changedByUserId: null,
          reason: null,
          changedAt: new Date('2026-12-02T03:05:00.000Z'),
        },
      ]);
    });

    it('deja la solicitud en cotización, sin historial, si queda otra cotización vigente', async () => {
      const { quoteRequest, quotes } = await seed('IN_QUOTATION', [
        { status: 'PARTIALLY_AWARDED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
        { status: 'QUOTED', expiresAt: '2026-12-31' },
      ]);

      await run('2026-12-02');

      expect(await statusOfQuote(quotes[1].id)).toBe('EXPIRED');
      expect(await statusOfRequest(quoteRequest.id)).toBe('IN_QUOTATION');
      expect(await requestHistory(quoteRequest.id)).toEqual([]);
    });

    it('vence la cotización de una solicitud desestimada sin cambiar la solicitud', async () => {
      const { quoteRequest, quotes } = await seed('DISMISSED', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);
      const requestBefore = await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: quoteRequest.id } });

      const outcome = await run('2026-12-02');

      expect(outcome).toEqual({ expired: 1, failed: 0 });
      expect(await quoteHistory(quotes[0].id)).toEqual([
        {
          from: 'QUOTED',
          to: 'EXPIRED',
          changedByUserId: null,
          reason: null,
          changedAt: new Date('2026-12-02T03:05:00.000Z'),
        },
      ]);
      expect(await getPrisma().quoteRequest.findUniqueOrThrow({ where: { id: quoteRequest.id } })).toEqual(
        requestBefore,
      );
      expect(await requestHistory(quoteRequest.id)).toEqual([]);
    });
  });

  describe('corridas repetidas', () => {
    it('la segunda corrida del mismo día no cambia ni duplica nada', async () => {
      await seed('IN_QUOTATION', [
        { status: 'PARTIALLY_AWARDED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
      ]);
      await run('2026-12-02');
      const after = await snapshot();

      const second = await run('2026-12-02');

      expect(second).toEqual({ expired: 0, failed: 0 });
      expect(await snapshot()).toEqual(after);
    });
  });

  describe('fallas', () => {
    it('si falla una cotización procesa las demás y la fallida se vence en la corrida siguiente', async () => {
      const first = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);
      const second = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);
      const third = await seed('IN_QUOTATION', [{ status: 'QUOTED', expiresAt: '2026-12-01' }]);
      failingQuotations.failingIds.add(second.quotes[0].id);
      const failedBefore = await snapshot();

      const outcome = await run('2026-12-02');

      expect(outcome).toEqual({ expired: 2, failed: 1 });
      expect(await statusOfQuote(first.quotes[0].id)).toBe('EXPIRED');
      expect(await statusOfQuote(third.quotes[0].id)).toBe('EXPIRED');
      expect(await statusOfQuote(second.quotes[0].id)).toBe('QUOTED');
      expect(await quoteHistory(second.quotes[0].id)).toEqual([]);
      const failedAfter = await snapshot();
      expect(failedAfter.quotes.find((quote) => quote.id === second.quotes[0].id)).toEqual(
        failedBefore.quotes.find((quote) => quote.id === second.quotes[0].id),
      );
      expect(failedAfter.requests.find((request) => request.id === second.quoteRequest.id)).toEqual(
        failedBefore.requests.find((request) => request.id === second.quoteRequest.id),
      );

      failingQuotations.failingIds.clear();
      const retry = await run('2026-12-03');

      expect(retry).toEqual({ expired: 1, failed: 0 });
      expect(await statusOfQuote(second.quotes[0].id)).toBe('EXPIRED');
    });

    it('si falla el cierre de la solicitud no queda nada de esa cotización', async () => {
      const { quoteRequest, quotes } = await seed('IN_QUOTATION', [
        { status: 'PARTIALLY_AWARDED', expiresAt: '2026-11-30' },
        { status: 'QUOTED', expiresAt: '2026-12-01' },
      ]);
      failingRequests.failingIds.add(quoteRequest.id);
      const before = await snapshot();

      const outcome = await run('2026-12-02');

      expect(outcome).toEqual({ expired: 0, failed: 1 });
      expect(await statusOfQuote(quotes[1].id)).toBe('QUOTED');
      expect(await quoteHistory(quotes[1].id)).toEqual([]);
      expect(await statusOfRequest(quoteRequest.id)).toBe('IN_QUOTATION');
      expect(await requestHistory(quoteRequest.id)).toEqual([]);
      expect(await snapshot()).toEqual(before);
    });
  });
});
