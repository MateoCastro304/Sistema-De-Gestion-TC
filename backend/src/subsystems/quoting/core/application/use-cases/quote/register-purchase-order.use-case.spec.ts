import { FakeClock } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { aDraftDetails } from '../../../../infrastructure/persistence/in-memory/quotation-details';
import {
  FACTORY_ID,
  QUOTATION_ID,
  QuotingWorld,
  REQUEST_ID,
} from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { Quotation, QuotationStatus } from '../../../domain/entities/quotation.entity';
import { QuoteItem } from '../../../domain/entities/quote-item.entity';
import { QuotationNotFound } from '../../../domain/errors/quotation-not-found.error';
import { QuotationNotQuoted } from '../../../domain/errors/quotation-not-quoted.error';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';
import { PurchaseOrderInput } from '../../../domain/value-objects/purchase-order.vo';
import { purchaseOrderDocument } from '../../../../infrastructure/persistence/in-memory/quoting-fakes';
import { RegisterPurchaseOrder, RegisterPurchaseOrderInput } from './register-purchase-order.use-case';

describe('RegisterPurchaseOrder', () => {
  const TODAY = '2026-12-14';
  const USER_ID = 7;
  const DOCUMENT_ID = '0a0e6b2c-6d3f-4b8e-9c1a-1a2b3c4d5e6f';
  let world: QuotingWorld;
  let useCase: RegisterPurchaseOrder;

  /** Una cotizada del 04/12/2026 con dos ítems de una pieza, vigente hasta hoy por omisión. */
  const given = (id = QUOTATION_ID, status: QuotationStatus = 'QUOTED', expiresAt = TODAY) => {
    const items = [1, 2].map((position) =>
      QuoteItem.create(world.itemProps(world.parts.add(FACTORY_ID).id, { quantity: 1 }), world.itemCatalog()).withId(
        id * 10 + position,
      ),
    );
    return world.quotations.seed(
      Quotation.reconstruct({
        id,
        quoteRequestId: REQUEST_ID,
        factoryId: FACTORY_ID,
        status,
        currency: 'ARS',
        generalDiscountPercentage: null,
        downPaymentPercentage: null,
        items,
        details: aDraftDetails({ sequence: id, quotedAt: '2026-12-04', expiresAt }),
      }),
    );
  };
  const order = (overrides: Partial<PurchaseOrderInput> = {}): PurchaseOrderInput => ({
    type: 'FORMAL',
    number: '4587',
    date: TODAY,
    documentId: DOCUMENT_ID,
    notes: null,
    ...overrides,
  });
  /** Todos los ítems de la cotización, al precio cotizado. */
  const allItems = (quotation: Quotation) =>
    quotation.getItems().map((item) => ({
      itemId: item.getId() as number,
      agreedUnitPrice: quotation.pricingOf(item).unitPrice,
    }));
  const input = (
    quotation: Quotation,
    overrides: Partial<RegisterPurchaseOrderInput> = {},
  ): RegisterPurchaseOrderInput => ({
    quotationId: quotation.getId(),
    order: order(),
    items: allItems(quotation),
    userId: USER_ID,
    ...overrides,
  });

  beforeEach(() => {
    world = new QuotingWorld();
    world.request({ status: 'IN_QUOTATION' });
    world.purchaseOrderDocuments.confirmed = [purchaseOrderDocument({ id: DOCUMENT_ID, quotationId: QUOTATION_ID })];
    useCase = new RegisterPurchaseOrder(
      world.quotations,
      world.headers,
      world.requests,
      world.purchaseOrders,
      world.purchaseOrderDocuments,
      world.workOrderCreator,
      world.transactions,
      new FakeClock(TODAY),
    );
  });

  it('adjudica la cotización: guarda el estado con el usuario, los precios pactados y la orden', async () => {
    const quotation = given();

    await expect(useCase.execute(input(quotation))).resolves.toEqual({ quotationId: QUOTATION_ID });

    expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual(['AWARDED']);
    expect(world.quotations.statusChanges).toHaveLength(1);
    expect(world.quotations.statusChanges[0].change.getChangedByUserId()).toBe(USER_ID);
    expect([...world.purchaseOrders.agreedPrices.keys()]).toEqual([11, 12]);
    const stored = await world.purchaseOrders.findByQuotationId(QUOTATION_ID);
    expect(stored?.registeredByUserId).toBe(USER_ID);
    expect(stored?.order.getNumber()).toBe('4587');
  });

  it('crea una orden de trabajo por ítem adjudicado, con su entrega pactada y a nombre del usuario', async () => {
    await useCase.execute(input(given()));

    expect(world.workOrderCreator.created.map((created) => [created.quoteItemId, created.userId])).toEqual([
      [11, USER_ID],
      [12, USER_ID],
    ]);
    // 15 días hábiles desde el lunes 14/12/2026.
    expect(world.workOrderCreator.created.every((created) => created.agreedDeliveryDate === '2027-01-04')).toBe(true);
    expect(world.workOrderCreator.created.every((created) => created.hasMaterial)).toBe(true);
  });

  it('todo ocurre en una sola transacción', async () => {
    await useCase.execute(input(given()));

    expect(world.transactions.runs).toBe(1);
  });

  it('con una selección parcial adjudica solo esos ítems', async () => {
    const quotation = given();

    await useCase.execute(input(quotation, { items: allItems(quotation).slice(0, 1) }));

    expect(await world.quotations.statusesByRequest(REQUEST_ID)).toEqual(['PARTIALLY_AWARDED']);
    expect(world.workOrderCreator.created).toHaveLength(1);
  });

  it('cierra la solicitud como concretada si no le quedan otras cotizaciones abiertas', async () => {
    await useCase.execute(input(given()));

    expect(world.requests.lockedReads).toEqual([REQUEST_ID]);
    expect(world.requests.statusChanges.map(({ change }) => change.getTo())).toEqual(['CONCLUDED']);
  });

  it.each<QuotationStatus>(['QUOTED', 'DRAFT'])(
    'si queda otra cotización %s, la solicitud sigue en cotización',
    async (otherStatus) => {
      const quotation = given();
      given(2, otherStatus);

      await useCase.execute(input(quotation));

      expect(world.requests.statusChanges).toEqual([]);
    },
  );

  it('una cotización inexistente responde que no existe y no escribe nada', async () => {
    await expect(useCase.execute({ ...input(given()), quotationId: 99 })).rejects.toThrow(QuotationNotFound);

    expect(world.transactions.runs).toBe(0);
  });

  it.each([
    ['es de otra cotización', [purchaseOrderDocument({ id: DOCUMENT_ID, quotationId: 99 })]],
    ['no se confirmó', []],
  ])('un documento que %s se rechaza en documentId antes de escribir', async (_reason, confirmed) => {
    world.purchaseOrderDocuments.confirmed = confirmed;

    await expect(useCase.execute(input(given()))).rejects.toMatchObject({ field: 'documentId' });

    expect(world.transactions.runs).toBe(0);
    expect(world.workOrderCreator.created).toEqual([]);
  });

  it('una orden informal sin documento no consulta documentos', async () => {
    const quotation = given();

    await expect(
      useCase.execute(input(quotation, { order: order({ type: 'INFORMAL', number: null, documentId: null }) })),
    ).resolves.toEqual({ quotationId: QUOTATION_ID });
    expect(world.purchaseOrderDocuments.held).toEqual([]);
  });

  it('bloquea el documento antes de guardar la orden', async () => {
    await useCase.execute(input(given()));

    expect(world.purchaseOrderDocuments.held).toEqual([DOCUMENT_ID]);
  });

  it('si la limpieza reservó el documento después de encontrarlo, se rechaza en documentId sin guardar la orden', async () => {
    world.purchaseOrderDocuments.unavailableToHold = true;

    await expect(useCase.execute(input(given()))).rejects.toMatchObject({ field: 'documentId' });

    expect(await world.purchaseOrders.findByQuotationId(QUOTATION_ID)).toBeNull();
    expect(world.workOrderCreator.created).toEqual([]);
  });

  it('un dato inválido de la selección se rechaza sin crear ninguna orden de trabajo', async () => {
    await expect(useCase.execute(input(given(), { items: [] }))).rejects.toThrow(QuotingValidationError);

    expect(world.workOrderCreator.created).toEqual([]);
    expect(await world.purchaseOrders.findByQuotationId(QUOTATION_ID)).toBeNull();
    expect(world.quotations.statusChanges).toEqual([]);
  });

  it('si otro pedido ya adjudicó la cotización, este no escribe y responde que no está cotizada', async () => {
    const quotation = given();
    jest.spyOn(world.quotations, 'saveStatusChange').mockResolvedValue(false);

    await expect(useCase.execute(input(quotation))).rejects.toThrow(QuotationNotQuoted);

    expect(world.workOrderCreator.created).toEqual([]);
    expect(await world.purchaseOrders.findByQuotationId(QUOTATION_ID)).toBeNull();
  });

  it('si falla la creación de una orden de trabajo, el error sale y la solicitud no se cierra', async () => {
    world.workOrderCreator.failOnCall = 2;

    await expect(useCase.execute(input(given()))).rejects.toThrow('Falla simulada');

    expect(world.requests.statusChanges).toEqual([]);
  });
});
