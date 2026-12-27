import { DismissQuoteRequest } from './dismiss-quote-request.use-case';
import { Quotation, QuotationStatus } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuoteRequestNotDismissable } from '../../../domain/errors/quote-request-not-dismissable.error';
import { QuoteRequestNotFound } from '../../../domain/errors/quote-request-not-found.error';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import {
  FACTORY_ID,
  QuotingWorld,
  REQUEST_ID,
  USER_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';

const input = { requestId: REQUEST_ID, reason: 'El cliente canceló el pedido', userId: USER_ID };

describe('DismissQuoteRequest', () => {
  let world: QuotingWorld;
  let useCase: DismissQuoteRequest;

  beforeEach(() => {
    world = new QuotingWorld();
    useCase = new DismissQuoteRequest(world.requests, world.quotations, world.parts, world.transactions, world.clock);
  });

  const seedQuotation = (
    id: number,
    status: QuotationStatus,
    partIds: number[] = [],
    expiresAt: string | null = null,
  ) =>
    world.quotations.seed(
      Quotation.reconstruct({
        id,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status,
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items: partIds.map((partId, index) =>
          QuoteItem.create(world.itemProps(partId), world.itemCatalog()).withId(id * 10 + index),
        ),
        details: aDraftDetails({ sequence: id, expiresAt }),
      }),
    );

  it('con solo borradores, pasa de En cotización a Desestimada sin volver a Pendiente', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    seedQuotation(1, 'DRAFT');
    seedQuotation(2, 'DRAFT');

    await useCase.execute(input);

    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('DISMISSED');
    expect(world.requests.statusChanges).toHaveLength(1);
    const [{ change }] = world.requests.statusChanges;
    expect(change.getFrom()).toBe('IN_QUOTATION');
    expect(change.getTo()).toBe('DISMISSED');
    expect(change.getReason()).toBe(input.reason);
  });

  it('elimina los borradores y las piezas que solo figuraban en ellos, y conserva las vencidas', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    const ownPart = world.parts.add(FACTORY_ID);
    const sharedPart = world.parts.add(FACTORY_ID);
    seedQuotation(1, 'DRAFT', [ownPart.id, sharedPart.id]);
    seedQuotation(2, 'EXPIRED', [sharedPart.id], '2026-11-30');

    await useCase.execute(input);

    expect(await world.quotations.findById(1)).toBeNull();
    expect(await world.quotations.findById(2)).not.toBeNull();
    expect(world.parts.deleted).toEqual([ownPart.id]);
  });

  it('con una cotización vigente, la rechaza sin eliminar nada', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 2 });
    seedQuotation(1, 'DRAFT');
    seedQuotation(2, 'QUOTED', [], '2026-12-04');

    await expect(useCase.execute(input)).rejects.toThrow(QuoteRequestNotDismissable);

    expect(await world.quotations.findById(1)).not.toBeNull();
    expect((await world.requests.findById(REQUEST_ID))?.getStatus()).toBe('IN_QUOTATION');
    expect(world.requests.statusChanges).toHaveLength(0);
  });

  it('si emiten un borrador mientras se desestima, no lo elimina y rechaza el pedido', async () => {
    world.request({ status: 'IN_QUOTATION', lastSequence: 1 });
    seedQuotation(1, 'DRAFT');
    const read = world.quotations.findByRequest.bind(world.quotations);
    jest.spyOn(world.quotations, 'findByRequest').mockImplementationOnce(async (requestId) => {
      const found = await read(requestId);
      seedQuotation(1, 'QUOTED', [], '2026-12-11');
      return found;
    });

    await expect(useCase.execute(input)).rejects.toThrow(QuoteRequestNotDismissable);

    expect(await world.quotations.findById(1)).not.toBeNull();
    expect(world.requests.statusChanges).toHaveLength(0);
  });

  it('lee la solicitud con bloqueo, dentro de la transacción', async () => {
    world.request();

    await useCase.execute(input);

    expect(world.requests.lockedReads).toEqual([REQUEST_ID]);
    expect(world.transactions.runs).toBe(1);
  });

  it('informa una solicitud inexistente', async () => {
    await expect(useCase.execute({ ...input, requestId: 99 })).rejects.toThrow(QuoteRequestNotFound);
  });
});
