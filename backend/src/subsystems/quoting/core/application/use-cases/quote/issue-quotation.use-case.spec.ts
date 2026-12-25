import { IssueQuotation } from './issue-quotation.use-case';
import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';

describe('IssueQuotation', () => {
  let world: QuotingWorld;

  const issueOn = (today: string) => new IssueQuotation(world.quotations, new FakeClock(today));

  beforeEach(() => {
    world = new QuotingWorld();
  });

  it('emite con la fecha de hoy del reloj y guarda la cotización emitida', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });

    const result = await issueOn('2026-11-20').execute({ quotationId: QUOTATION_ID });

    const saved = await world.quotations.findById(QUOTATION_ID);
    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect(saved?.getStatus()).toBe('QUOTED');
    expect(saved?.getQuotedAt()).toBe('2026-11-20');
  });

  it('cuenta como hábil un feriado de lunes a viernes (RN29)', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });

    // 7 días hábiles desde el jueves 03/12: 04, 07, 08 (feriado, se cuenta), 09, 10, 11 y 14.
    await issueOn('2026-12-03').execute({ quotationId: QUOTATION_ID });

    expect((await world.quotations.findById(QUOTATION_ID))?.getExpiresAt()).toBe('2026-12-14');
  });

  it('informa una cotización inexistente', async () => {
    await expect(issueOn('2026-11-20').execute({ quotationId: 99 })).rejects.toThrow(QuotationNotFound);
  });
});
