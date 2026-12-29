import { IssueQuotation } from './issue-quotation.use-case';
import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { QUOTATION_ID, QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationNotDraft } from '../../../domain/errors/quotation-not-draft.error';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { StatusChange } from '../../../domain/value-objects/status-change.vo';

describe('IssueQuotation', () => {
  let world: QuotingWorld;

  const issueOn = (today: string) => new IssueQuotation(world.quotations, world.transactions, new FakeClock(today));

  beforeEach(() => {
    world = new QuotingWorld();
  });

  it('emite con la fecha de hoy del reloj y guarda la cotización emitida', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });

    const result = await issueOn('2026-11-20').execute({ quotationId: QUOTATION_ID, userId: 7 });

    const saved = await world.quotations.findById(QUOTATION_ID);
    expect(result).toEqual({ quotationId: QUOTATION_ID });
    expect(saved?.getStatus()).toBe('QUOTED');
    expect(saved?.getQuotedAt()).toBe('2026-11-20');
  });

  it('registra en el historial quién la emitió, dentro de la transacción', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });

    await issueOn('2026-11-20').execute({ quotationId: QUOTATION_ID, userId: 7 });

    const at = new Date('2026-11-20T12:00:00.000Z');
    expect(world.quotations.statusChanges).toEqual([
      { quotationId: QUOTATION_ID, change: StatusChange.byUser('DRAFT', 'QUOTED', at, 7) },
    ]);
    expect(world.transactions.runs).toBe(1);
  });

  it('si otro pedido cambió su estado después de leerla, la rechaza y no la guarda', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });
    jest.spyOn(world.quotations, 'saveStatusChange').mockResolvedValue(false);
    const save = jest.spyOn(world.quotations, 'save');

    await expect(issueOn('2026-11-20').execute({ quotationId: QUOTATION_ID, userId: 7 })).rejects.toThrow(
      QuotationNotDraft,
    );

    expect(save).not.toHaveBeenCalled();
  });

  it('cuenta como hábil un feriado de lunes a viernes (RN29)', async () => {
    world.quotation({ items: 1, paymentTerms: '50 % anticipo' });

    // 7 días hábiles desde el jueves 03/12: 04, 07, 08 (feriado, se cuenta), 09, 10, 11 y 14.
    await issueOn('2026-12-03').execute({ quotationId: QUOTATION_ID, userId: 7 });

    expect((await world.quotations.findById(QUOTATION_ID))?.getExpiresAt()).toBe('2026-12-14');
  });

  it('informa una cotización inexistente', async () => {
    await expect(issueOn('2026-11-20').execute({ quotationId: 99, userId: 7 })).rejects.toThrow(QuotationNotFound);
  });
});
