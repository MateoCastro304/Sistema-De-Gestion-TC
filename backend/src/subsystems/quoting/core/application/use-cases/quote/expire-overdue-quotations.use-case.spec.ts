import { Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../../shared/clock/clock.port';
import { SystemClock } from '../../../../../../shared/clock/system-clock';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import { FACTORY_ID, QuotingWorld, REQUEST_ID } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { Quotation, QuotationStatus } from '../../../domain/entities/quotation.entity';
import { QuoteRequestStatus } from '../../../domain/entities/quote-request.entity';
import { StatusChange } from '../../../domain/value-objects/status-change.vo';
import { ExpireOverdueQuotations } from './expire-overdue-quotations.use-case';

/** La corrida de las 00:05 de Córdoba del miércoles 02/12/2026. */
class RunClock extends ClockPort {
  static readonly AT = new Date('2026-12-02T03:05:00.000Z');

  now(): Date {
    return RunClock.AT;
  }

  today(): string {
    return '2026-12-02';
  }

  dateOf(instant: Date): string {
    return new SystemClock().dateOf(instant);
  }

  endOfDay(date: string): Date {
    return new Date(`${date}T23:59:59.999-03:00`);
  }
}

describe('ExpireOverdueQuotations', () => {
  let world: QuotingWorld;
  let useCase: ExpireOverdueQuotations;

  /** Una cotización de la solicitud COT-123 que vence el `expiresAt` dado. */
  const given = (id: number, status: QuotationStatus, expiresAt = '2026-12-01', requestId = REQUEST_ID) =>
    world.quotations.seed(
      Quotation.reconstruct({
        id,
        quoteRequestId: requestId,
        factoryId: FACTORY_ID,
        status,
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: [],
        details: aDraftDetails({ sequence: id, quotedAt: '2026-11-20', expiresAt }),
      }),
    );

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new ExpireOverdueQuotations(world.quotations, world.requests, world.transactions, new RunClock());
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('vence las cotizadas con el vencimiento anterior al día, cada una en su transacción, con el cambio del sistema', async () => {
    world.request({ status: 'IN_QUOTATION' });
    given(1, 'QUOTED', '2026-11-30');
    given(2, 'QUOTED', '2026-12-01');
    given(3, 'QUOTED', '2026-12-02');

    await expect(useCase.execute()).resolves.toEqual({ expired: 2, failed: 0 });

    expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual(['EXPIRED', 'EXPIRED', 'QUOTED']);
    expect(world.quotations.statusChanges.map(({ quotationId }) => quotationId)).toEqual([1, 2]);
    expect(
      world.quotations.statusChanges.every(({ change }) =>
        change.equals(StatusChange.bySystem<QuotationStatus>('QUOTED', 'EXPIRED', RunClock.AT)),
      ),
    ).toBe(true);
    expect(world.transactions.runs).toBe(2);
    expect(world.requests.lockedReads).toEqual([REQUEST_ID, REQUEST_ID]);
  });

  it('si una cotización falla, procesa las demás, la deja como estaba y registra la falla', async () => {
    world.request({ status: 'IN_QUOTATION' });
    given(1, 'QUOTED');
    given(2, 'QUOTED');
    given(3, 'QUOTED');
    const save = world.quotations.saveStatusChange.bind(world.quotations);
    jest
      .spyOn(world.quotations, 'saveStatusChange')
      .mockImplementation(async (id, change) =>
        id === 2 ? Promise.reject(new Error('base caída')) : save(id, change),
      );

    await expect(useCase.execute()).resolves.toEqual({ expired: 2, failed: 1 });

    expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual(['EXPIRED', 'QUOTED', 'EXPIRED']);
    expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringContaining('cotización 2'));
  });

  it('con dos cotizaciones de la misma solicitud, la solicitud evalúa su cierre en cada una y se concreta una sola vez', async () => {
    world.request({ status: 'IN_QUOTATION' });
    given(1, 'PARTIALLY_AWARDED');
    given(2, 'QUOTED');
    given(3, 'QUOTED');

    await expect(useCase.execute()).resolves.toEqual({ expired: 2, failed: 0 });

    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('CONCLUDED');
    expect(world.requests.statusChanges).toHaveLength(1);
    expect(
      world.requests.statusChanges[0].change.equals(
        StatusChange.bySystem<QuoteRequestStatus>('IN_QUOTATION', 'CONCLUDED', new Date(RunClock.AT.getTime() + 1)),
      ),
    ).toBe(true);
  });

  it('no sigue con la solicitud si la cotización ya no estaba para vencer al escribir', async () => {
    world.request({ status: 'IN_QUOTATION' });
    given(1, 'QUOTED');
    jest.spyOn(world.quotations, 'saveStatusChange').mockResolvedValue(false);

    await expect(useCase.execute()).resolves.toEqual({ expired: 0, failed: 0 });

    expect(world.requests.lockedReads).toEqual([]);
    expect(world.requests.statusChanges).toEqual([]);
  });
});
