import { CreateQuotation, CreateQuotationInput } from './create-quotation.use-case';
import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { QuotingWorld, REQUEST_ID, USER_ID } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { QuoteRequestClosed } from '../../../domain/errors/quote-request-closed.error';
import { StatusChange } from '../../../domain/value-objects/status-change.vo';

describe('CreateQuotation', () => {
  let world: QuotingWorld;
  let useCase: CreateQuotation;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new CreateQuotation(world.requests, world.quotations, world.transactions, new FakeClock('2026-11-20'));
  });

  const input = (overrides: Partial<CreateQuotationInput> = {}): CreateQuotationInput => ({
    requestId: REQUEST_ID,
    userId: USER_ID,
    currency: 'ARS',
    exchangeRate: 1385.5,
    validityDays: 7,
    notes: 'Entrega en planta',
    ...overrides,
  });

  it('crea el borrador número 1 de la solicitud y la pasa a estar en cotización', async () => {
    world.request();

    const { quotationId } = await useCase.execute(input());

    const quotation = await world.quotations.findById(quotationId);
    expect(quotation).toMatchObject({ _status: 'DRAFT', _sequence: 1, _currency: 'ARS' });
    expect(quotation?.getQuoteRequestId()).toBe(REQUEST_ID);
    expect(quotation?.getItems()).toEqual([]);
    expect(quotation?.getExchangeRate()).toBe(1385.5);
    expect(quotation?.getNotes()).toBe('Entrega en planta');
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('IN_QUOTATION');
    expect(world.transactions.runs).toBe(1);
  });

  it('registra la creación del borrador y el paso de la solicitud a en cotización en el mismo instante', async () => {
    world.request();
    const create = jest.spyOn(world.quotations, 'create');
    const at = new Date('2026-11-20T12:00:00.000Z');

    await useCase.execute(input({ userId: 7 }));

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ responsibleUserId: 7, createdAt: at }));
    expect(world.requests.statusChanges).toEqual([
      { requestId: REQUEST_ID, change: StatusChange.byUser('PENDING', 'IN_QUOTATION', at, 7) },
    ]);
  });

  it('deja como responsable a quien la crea', async () => {
    world.request();

    const { quotationId } = await useCase.execute(input({ userId: 7 }));

    expect((await world.quotations.findById(quotationId))?.getResponsibleUserId()).toBe(7);
  });

  it('con una cotización previa numera la siguiente y la solicitud sigue en cotización', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });

    const { quotationId } = await useCase.execute(input());

    expect((await world.quotations.findById(quotationId))?.getSequence()).toBe(2);
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('IN_QUOTATION');
  });

  it('crea la cotización aunque no lleguen notas', async () => {
    world.request();

    const { quotationId } = await useCase.execute(input({ notes: undefined }));

    expect((await world.quotations.findById(quotationId))?.getNotes()).toBeNull();
  });

  it('lee la solicitud bloqueada dentro de la transacción, antes de reservar el número', async () => {
    world.request();
    const events: string[] = [];
    const run = world.transactions.runInTransaction.bind(world.transactions);
    jest.spyOn(world.transactions, 'runInTransaction').mockImplementation(async (work) => {
      events.push('begin');
      const result = await run(work);
      events.push('commit');
      return result;
    });
    const lockedRead = world.requests.findByIdForUpdate.bind(world.requests);
    jest.spyOn(world.requests, 'findByIdForUpdate').mockImplementation(async (id) => {
      events.push('lockedRead');
      return await lockedRead(id);
    });
    const reserve = world.requests.reserveQuotationSequence.bind(world.requests);
    jest.spyOn(world.requests, 'reserveQuotationSequence').mockImplementation(async (id) => {
      events.push('reserve');
      return await reserve(id);
    });

    await useCase.execute(input());

    expect(events).toEqual(['begin', 'lockedRead', 'reserve', 'commit']);
    expect(world.requests.lockedReads).toEqual([REQUEST_ID]);
  });

  it('rechaza una solicitud inexistente con una validación sobre requestId', async () => {
    await expect(useCase.execute(input({ requestId: 999 }))).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      field: 'requestId',
    });
    expect(world.requests.lockedReads).toEqual([999]);
  });

  it.each(['CONCLUDED', 'DISMISSED'] as const)(
    'con la solicitud %s al leerla bloqueada no crea nada, no consume un número ni cambia su estado',
    async (status) => {
      world.request({ status, lastSequence: 3 });

      await expect(useCase.execute(input())).rejects.toThrow(QuoteRequestClosed);

      expect(world.requests.lockedReads).toEqual([REQUEST_ID]);
      expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual([]);
      expect(world.requests.lastSequenceOf(REQUEST_ID)).toBe(3);
      expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe(status);
    },
  );

  it('con datos inválidos no crea la cotización y la solicitud sigue pendiente', async () => {
    world.request();

    await expect(useCase.execute(input({ exchangeRate: 0 }))).rejects.toMatchObject({ field: 'exchangeRate' });

    expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual([]);
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('PENDING');
  });
});
