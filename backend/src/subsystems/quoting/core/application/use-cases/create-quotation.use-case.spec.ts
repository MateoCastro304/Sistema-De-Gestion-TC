import { CreateQuotation, CreateQuotationInput } from './create-quotation.use-case';
import { QuotingWorld, REQUEST_ID, USER_ID } from '../../../infrastructure/persistence/in-memory/quoting-world';
import { QuotationRequestClosed } from '../../domain/errors/quotation-request-closed.error';

describe('CreateQuotation', () => {
  let world: QuotingWorld;
  let useCase: CreateQuotation;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new CreateQuotation(world.requests, world.quotations, world.transactions);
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

  it('rechaza una solicitud inexistente con una validación sobre requestId', async () => {
    await expect(useCase.execute(input({ requestId: 999 }))).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      field: 'requestId',
    });
  });

  it('con la solicitud cerrada no crea nada ni consume un número', async () => {
    world.request({ status: 'CONCLUDED', lastSequence: 3 });

    await expect(useCase.execute(input())).rejects.toThrow(QuotationRequestClosed);

    expect(await world.quotations.countByRequest(REQUEST_ID)).toBe(0);
    expect(world.requests.lastSequenceOf(REQUEST_ID)).toBe(3);
  });

  it('con datos inválidos no crea la cotización y la solicitud sigue pendiente', async () => {
    world.request();

    await expect(useCase.execute(input({ exchangeRate: 0 }))).rejects.toMatchObject({ field: 'exchangeRate' });

    expect(await world.quotations.countByRequest(REQUEST_ID)).toBe(0);
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('PENDING');
  });
});
