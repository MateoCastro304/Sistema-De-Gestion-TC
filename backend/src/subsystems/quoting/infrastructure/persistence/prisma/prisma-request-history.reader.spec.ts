import type { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { PrismaRequestHistoryReader } from './prisma-request-history.reader';

const status = (name: string) => ({ name });

describe('PrismaRequestHistoryReader', () => {
  const clientWith = (overrides: { request: unknown; requestChanges?: unknown[]; quoteChanges?: unknown[] }) =>
    ({
      current: () => ({
        quoteRequest: { findUnique: async () => overrides.request },
        quoteRequestStatusChange: { findMany: async () => overrides.requestChanges ?? [] },
        quoteStatusChange: { findMany: async () => overrides.quoteChanges ?? [] },
      }),
    }) as unknown as PrismaClientProvider;

  it('no devuelve nada si la solicitud no existe', async () => {
    const reader = new PrismaRequestHistoryReader(clientWith({ request: null }));

    await expect(reader.ofRequest(9)).resolves.toEqual([]);
  });

  it('mezcla los cambios de la solicitud y de sus cotizaciones por instante, con el código de cada cotización', async () => {
    const reader = new PrismaRequestHistoryReader(
      clientWith({
        request: { number: 120 },
        requestChanges: [
          {
            changedAt: new Date('2026-11-02T13:00:00.000Z'),
            fromStatus: null,
            toStatus: status('PENDING'),
            changedByUserId: 4,
            reason: null,
          },
          {
            changedAt: new Date('2026-11-03T13:00:00.000Z'),
            fromStatus: status('PENDING'),
            toStatus: status('IN_QUOTATION'),
            changedByUserId: 3,
            reason: null,
          },
        ],
        quoteChanges: [
          {
            changedAt: new Date('2026-11-03T13:00:00.000Z'),
            fromStatus: null,
            toStatus: status('DRAFT'),
            changedByUserId: 3,
            reason: null,
            quote: { sequence: 1 },
          },
          {
            changedAt: new Date('2026-11-14T03:05:00.000Z'),
            fromStatus: status('QUOTED'),
            toStatus: status('EXPIRED'),
            changedByUserId: null,
            reason: null,
            quote: { sequence: 1 },
          },
        ],
      }),
    );

    const history = await reader.ofRequest(1);

    expect(history.map((change) => [change.quotationCode, change.from, change.to, change.changedByUserId])).toEqual([
      [null, null, 'PENDING', 4],
      [null, 'PENDING', 'IN_QUOTATION', 3],
      ['COT-120-1', null, 'DRAFT', 3],
      ['COT-120-1', 'QUOTED', 'EXPIRED', null],
    ]);
  });
});
