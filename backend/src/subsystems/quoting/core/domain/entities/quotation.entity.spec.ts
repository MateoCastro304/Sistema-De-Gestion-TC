import { aDraftDetails } from '../../../infrastructure/persistence/in-memory/quotation-details';
import { ItemCatalog } from '../ports/catalog-directory.port';
import { Quotation, QuotationDetails, QuotationStatus } from './quotation.entity';
import { StatusChange } from '../value-objects/status-change.vo';
import { NewItemProps, QuoteItem } from './quote-item.entity';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
import { QuotationNotQuoted } from '../errors/quotation-not-quoted.error';
import { QuotationExpired } from '../errors/quotation-expired.error';
import { PurchaseOrderInvalid } from '../errors/purchase-order-invalid.error';
import { QuotingValidationError } from '../errors/quoting-validation.error';
import { PurchaseOrderInput } from '../value-objects/purchase-order.vo';
import { PaymentTermsRequired } from '../errors/payment-terms-required.error';
import { QuoteItemNotFound } from '../errors/quote-item-not-found.error';
import { QuotationWithoutItems } from '../errors/quotation-without-items.error';
import { CommercialConditions, CommercialConditionsInput } from '../value-objects/commercial-conditions.vo';

describe('Quotation', () => {
  const catalog: ItemCatalog = {
    materials: [
      { id: 1, name: 'Acero', quality: '1045', active: true },
      { id: 2, name: 'Acero', quality: '1045', active: true },
    ],
    processTypes: [
      { id: 2, name: 'Torno CNC' },
      { id: 3, name: 'Fresado' },
      { id: 4, name: 'Rectificado' },
    ],
    suppliers: [
      { id: 1, legalName: 'Material 1', kind: 'MATERIAL', active: true },
      { id: 9, legalName: 'Material 9', kind: 'MATERIAL', active: true },
      { id: 10, legalName: 'Proceso 10', kind: 'PROCESS', active: true },
      { id: 6, legalName: 'Pintura 6', kind: 'PAINT', active: true },
      { id: 8, legalName: 'Repuesto 8', kind: 'REPLACEMENT', active: true },
    ],
  };
  const aNewItem = (partId = 1): NewItemProps => ({
    partId,
    description: 'Eje',
    quantity: 1,
    deliveryDays: 10,
    material: { materialId: 1, presentation: 'Barra', unit: 'KG', supplierId: 1, quantity: 1, unitPrice: 100000 },
  });

  const anItem = (id: number | null, unitPrice = 100000) => {
    const item = QuoteItem.create(
      {
        partId: 1,
        description: 'Eje',
        quantity: 1,
        deliveryDays: 10,
        material: { materialId: 1, presentation: 'Barra', unit: 'KG', supplierId: 1, quantity: 1, unitPrice },
      },
      catalog,
    );
    return id === null
      ? item
      : QuoteItem.reconstruct({
          id,
          partId: 1,
          description: item.getDescription(),
          quantity: 1,
          deliveryDays: 10,
          documentIds: [],
          material: item.getMaterial(),
          ownProcesses: [],
          outsourcedProcesses: [],
          painting: null,
          spareParts: [],
          discount: null,
          lastOwnProcessId: 0,
          lastOutsourcedProcessId: 0,
          lastSparePartId: 0,
        });
  };

  const aQuotation = (
    overrides: Partial<{
      status: QuotationStatus;
      general: number | null;
      downPayment: number | null;
      items: QuoteItem[];
      details: Partial<QuotationDetails>;
      paymentTerms: string | null;
    }> = {},
  ) =>
    Quotation.reconstruct({
      id: 1,
      quoteRequestId: 10,
      factoryId: 2,
      status: overrides.status ?? 'DRAFT',
      currency: 'ARS',
      generalDiscountPercentage: overrides.general ?? null,
      downPaymentPercentage: overrides.downPayment ?? null,
      items: overrides.items ?? [],
      paymentTerms: overrides.paymentTerms ?? null,
      details: aDraftDetails(overrides.details),
    });

  describe('registerItem()', () => {
    it('crea el ítem y lo deja al final', () => {
      const quotation = aQuotation({ items: [anItem(1)] });
      const item = quotation.registerItem(aNewItem(), catalog);

      expect(quotation.positionOf(item)).toBe(2);
      expect(quotation.getItems()).toHaveLength(2);
    });

    it('rechaza una cotización que no es un borrador', () => {
      expect(() => aQuotation({ status: 'QUOTED' }).registerItem(aNewItem(), catalog)).toThrow(QuotationNotDraft);
    });

    it('permite la misma pieza en dos ítems', () => {
      const quotation = aQuotation({ items: [anItem(1)] });

      quotation.registerItem(aNewItem(), catalog);

      expect(quotation.getItems().map((item) => item.getPartId())).toEqual([1, 1]);
    });
  });

  describe('pricingOf() y totals()', () => {
    it('aplica el descuento general a cada ítem y suma los totales', () => {
      const quotation = aQuotation({ general: 3, downPayment: 30, items: [anItem(1, 100000), anItem(2, 50000)] });

      expect(quotation.pricingOf(quotation.getItem(2))).toMatchObject({
        generalDiscountAmount: 1500,
        totalPrice: 48500,
      });
      expect(quotation.totals()).toEqual({
        subtotal: 150000,
        generalDiscountAmount: 4500,
        itemDiscountsAmount: 0,
        discountTotal: 4500,
        finalPrice: 145500,
        downPaymentAmount: 43650,
      });
    });

    it('da totales en cero sin ítems y sin seña', () => {
      expect(aQuotation().totals()).toEqual({
        subtotal: 0,
        generalDiscountAmount: 0,
        itemDiscountsAmount: 0,
        discountTotal: 0,
        finalPrice: 0,
        downPaymentAmount: null,
      });
    });
  });

  describe('con un conjunto', () => {
    /** Conjunto 61 de una unidad con armado propio por 1.000 y un componente 62 de 100.000. */
    const anAssembly = () => {
      const item = aQuotation().registerItem(
        {
          ...aNewItem(),
          type: 'ASSEMBLY',
          material: null,
          ownProcesses: [{ processTypeId: 2, description: 'Armado', hoursPerUnit: 1, hourlyRate: 1000 }],
          components: [{ partId: 2, description: 'Eje', quantityPerAssembly: 1, material: aNewItem().material }],
        },
        catalog,
      );
      let id = 61;
      return item.withIds(() => id++);
    };

    it('aplica el descuento general sobre el total del conjunto, con sus componentes', () => {
      const quotation = aQuotation({ general: 10, items: [anAssembly()] });

      expect(quotation.totals()).toMatchObject({ subtotal: 101000, finalPrice: 90900 });
    });

    it('no admite un descuento sobre un componente', () => {
      const quotation = aQuotation({ items: [anAssembly()] });
      const conditions = CommercialConditions.create({
        paymentTerms: 'Contado',
        itemDiscounts: [{ itemId: 62, percentage: 10, reason: 'Volumen' }],
      });

      expect(() => quotation.applyCommercialConditions(conditions)).toThrow(
        expect.objectContaining({ field: 'itemDiscounts[0].itemId', message: 'El ítem no es de esta cotización.' }),
      );
    });
  });

  describe('modifyItem() y removeItem()', () => {
    it('renumera los ítems restantes al eliminar uno', () => {
      const quotation = aQuotation({ items: [anItem(1), anItem(2), anItem(3)] });

      quotation.removeItem(2);

      expect(quotation.getItems().map((item) => [item.getId(), quotation.positionOf(item)])).toEqual([
        [1, 1],
        [3, 2],
      ]);
    });

    it('informa un ítem que no es de la cotización antes de revisar el estado', () => {
      const quotation = aQuotation({ status: 'QUOTED', items: [anItem(1)] });

      expect(() => quotation.modifyItem(9, { quantity: 2 }, catalog)).toThrow(QuoteItemNotFound);
      expect(() => quotation.removeItem(9)).toThrow(QuoteItemNotFound);
    });

    it('rechaza modificar o eliminar en una cotización que no es un borrador', () => {
      const quotation = aQuotation({ status: 'QUOTED', items: [anItem(1)] });

      expect(() => quotation.modifyItem(1, { quantity: 2 }, catalog)).toThrow(QuotationNotDraft);
      expect(() => quotation.removeItem(1)).toThrow(QuotationNotDraft);
    });
  });

  describe('draft()', () => {
    const props = {
      createdAt: new Date('2026-11-20T12:00:00.000Z'),
      quoteRequestId: 10,
      factoryId: 2,
      sequence: 1,
      responsibleUserId: 5,
      currency: 'ARS' as const,
      exchangeRate: 1385.5,
      validityDays: 7,
      notes: null,
    };

    it('arma los datos de una cotización nueva con los datos generales validados', () => {
      const draft = Quotation.draft(props);

      expect(draft).toMatchObject({
        quoteRequestId: 10,
        factoryId: 2,
        sequence: 1,
        responsibleUserId: 5,
        currency: 'ARS',
      });
      expect(draft.general).toMatchObject({ exchangeRate: 1385.5, validityDays: 7, notes: null });
    });

    it('rechaza una moneda que no es ARS ni USD', () => {
      expect(() => Quotation.draft({ ...props, currency: 'EUR' as never })).toThrow(
        expect.objectContaining({ code: 'VALIDATION_ERROR', field: 'currency' }),
      );
    });

    it('rechaza datos generales inválidos', () => {
      expect(() => Quotation.draft({ ...props, exchangeRate: 0 })).toThrow(
        expect.objectContaining({ field: 'exchangeRate' }),
      );
    });
  });

  describe('modifyGeneralData()', () => {
    it('actualiza lo que llega y deja lo demás', () => {
      const quotation = aQuotation();

      quotation.modifyGeneralData({ validityDays: 10, notes: 'Entrega en planta' });

      expect(quotation.getValidityDays()).toBe(10);
      expect(quotation.getNotes()).toBe('Entrega en planta');
      expect(quotation.getExchangeRate()).toBe(1050);
    });

    it('con notes en null borra las notas', () => {
      const quotation = aQuotation();
      quotation.modifyGeneralData({ notes: 'algo' });

      quotation.modifyGeneralData({ notes: null });

      expect(quotation.getNotes()).toBeNull();
    });

    it('no recalcula los costos ni los precios de los ítems cuando cambia el dólar (RN28)', () => {
      const quotation = aQuotation({ items: [anItem(1, 100000)] });
      const before = quotation.totals();

      quotation.modifyGeneralData({ exchangeRate: 1500 });

      expect(quotation.totals()).toEqual(before);
    });

    it('rechaza un cuerpo sin ningún dato', () => {
      expect(() => aQuotation().modifyGeneralData({})).toThrow(expect.objectContaining({ field: 'body' }));
    });

    it('deja la cotización como estaba si un dato no cumple', () => {
      const quotation = aQuotation();

      expect(() => quotation.modifyGeneralData({ validityDays: 400, notes: 'x' })).toThrow(
        expect.objectContaining({ field: 'validityDays' }),
      );
      expect(quotation.getValidityDays()).toBe(7);
      expect(quotation.getNotes()).toBeNull();
    });

    it('revisa el estado antes que los datos', () => {
      const quotation = aQuotation({ status: 'QUOTED' });

      expect(() => quotation.modifyGeneralData({ exchangeRate: -1 })).toThrow(QuotationNotDraft);
    });
  });

  describe('issue()', () => {
    const ISSUED_AT = new Date('2026-11-20T12:00:00.000Z');
    const issuable = (overrides: Parameters<typeof aQuotation>[0] = {}) =>
      aQuotation({ items: [anItem(1)], paymentTerms: '50 % anticipo', ...overrides });

    it('pasa a cotizada, registra la fecha y fija el vencimiento en días hábiles (RN29)', () => {
      const quotation = issuable();

      const change = quotation.issue('2026-11-20', ISSUED_AT, 7);

      expect(change).toEqual(StatusChange.byUser('DRAFT', 'QUOTED', ISSUED_AT, 7));
      expect(quotation.getStatus()).toBe('QUOTED');
      expect(quotation.getQuotedAt()).toBe('2026-11-20');
      expect(quotation.getExpiresAt()).toBe('2026-12-01');
      expect(quotation.getExchangeRate()).toBe(1050);
    });

    it('el precio final es la suma de los precios totales de los ítems con sus descuentos (RN25)', () => {
      const quotation = issuable({ items: [anItem(1, 100000), anItem(2, 50000)], general: 10 });

      quotation.issue('2026-11-20', ISSUED_AT, 7);

      const expected = quotation.getItems().reduce((total, item) => total + quotation.pricingOf(item).totalPrice, 0);
      expect(quotation.totals().finalPrice).toBeCloseTo(expected, 2);
    });

    it('rechaza una cotización sin ítems', () => {
      expect(() => issuable({ items: [] }).issue('2026-11-20', ISSUED_AT, 7)).toThrow(QuotationWithoutItems);
    });

    it('rechaza una cotización sin condición de pago', () => {
      const quotation = issuable({ paymentTerms: null });

      expect(() => quotation.issue('2026-11-20', ISSUED_AT, 7)).toThrow(PaymentTermsRequired);
      expect(quotation.getStatus()).toBe('DRAFT');
    });

    it('sin ítems y sin condición de pago, prevalece la falta de ítems', () => {
      const quotation = aQuotation({ items: [], paymentTerms: null });

      expect(() => quotation.issue('2026-11-20', ISSUED_AT, 7)).toThrow(QuotationWithoutItems);
    });

    it('rechaza emitir otra vez y no cambia las fechas', () => {
      const quotation = issuable({
        status: 'QUOTED',
        paymentTerms: 'x',
        details: { quotedAt: '2026-11-01', expiresAt: '2026-11-10' },
      });

      expect(() => quotation.issue('2026-11-20', ISSUED_AT, 7)).toThrow(QuotationNotDraft);
      expect(quotation.getQuotedAt()).toBe('2026-11-01');
      expect(quotation.getExpiresAt()).toBe('2026-11-10');
    });
  });

  describe('assertDeletable()', () => {
    it('acepta un borrador y rechaza una cotización emitida (RN31)', () => {
      expect(() => aQuotation().assertDeletable()).not.toThrow();
      expect(() => aQuotation({ status: 'QUOTED' }).assertDeletable()).toThrow(QuotationNotDraft);
    });
  });

  describe('applyCommercialConditions()', () => {
    const conditions = (input: Omit<CommercialConditionsInput, 'paymentTerms'> = {}) =>
      CommercialConditions.create({ paymentTerms: '30 días fecha factura', ...input });
    const volume = (itemId: number, percentage = 10) => ({ itemId, percentage, reason: 'Volumen' });
    const frequent = { percentage: 3, reason: 'Cliente frecuente' };

    const withQuantity = (id: number, quantity: number, unitPrice: number) => {
      const quotation = aQuotation({ items: [anItem(id, unitPrice)] });
      quotation.modifyItem(id, { quantity }, catalog);
      return quotation;
    };

    it('registra las condiciones y recalcula ítems, totales y seña', () => {
      const second = withQuantity(2, 4, 50000).getItem(2);
      const quotation = aQuotation({ items: [anItem(1, 100000), second] });

      quotation.applyCommercialConditions(
        conditions({ generalDiscount: frequent, itemDiscounts: [volume(1)], downPaymentPercentage: 30 }),
      );

      expect(quotation.getPaymentTerms()).toBe('30 días fecha factura');
      expect(quotation.getGeneralDiscountReason()).toBe('Cliente frecuente');
      expect(quotation.getItem(1).getDiscount()).toEqual({ percentage: 10, reason: 'Volumen' });
      expect(quotation.pricingOf(quotation.getItem(1))).toMatchObject({ unitPrice: 87300, totalPrice: 87300 });
      expect(quotation.pricingOf(quotation.getItem(2))).toMatchObject({ unitPrice: 12125, totalPrice: 48500 });
      expect(quotation.totals()).toEqual({
        subtotal: 150000,
        generalDiscountAmount: 4500,
        itemDiscountsAmount: 9700,
        discountTotal: 14200,
        finalPrice: 135800,
        downPaymentAmount: 40740,
      });
    });

    it('sin descuentos ni seña deja los precios sin cambios', () => {
      const quotation = aQuotation({ items: [anItem(1)] });

      quotation.applyCommercialConditions(conditions());

      expect(quotation.totals()).toMatchObject({ finalPrice: 100000, discountTotal: 0, downPaymentAmount: null });
    });

    it('recalcula la seña cuando cambia un descuento', () => {
      const quotation = aQuotation({ downPayment: 30, items: [anItem(1, 200000)] });
      expect(quotation.totals().downPaymentAmount).toBe(60000);

      quotation.applyCommercialConditions(
        conditions({ generalDiscount: { percentage: 10, reason: 'x' }, downPaymentPercentage: 30 }),
      );

      expect(quotation.totals()).toMatchObject({ finalPrice: 180000, downPaymentAmount: 54000 });
    });

    it('reemplaza todo: cambia un descuento de ítem y quita lo que no llega', () => {
      const quotation = aQuotation({ items: [anItem(1), anItem(2)] });
      quotation.applyCommercialConditions(
        conditions({ generalDiscount: frequent, itemDiscounts: [volume(1), volume(2)], downPaymentPercentage: 30 }),
      );

      quotation.applyCommercialConditions(conditions({ itemDiscounts: [volume(1, 5)] }));

      expect(quotation.getItem(1).getDiscount()?.percentage).toBe(5);
      expect(quotation.getItem(2).getDiscount()).toBeNull();
      expect(quotation.getGeneralDiscountPercentage()).toBeNull();
      expect(quotation.getGeneralDiscountReason()).toBeNull();
      expect(quotation.getDownPaymentPercentage()).toBeNull();

      quotation.applyCommercialConditions(conditions());

      expect(quotation.getItems().map((item) => item.getDiscount())).toEqual([null, null]);
      expect(quotation.totals().itemDiscountsAmount).toBe(0);
    });

    it.each([
      ['solo el general', { generalDiscount: frequent }, { totalPrice: 97000, generalDiscountAmount: 3000 }],
      ['solo el del ítem', { itemDiscounts: [volume(1)] }, { totalPrice: 90000, generalDiscountAmount: 0 }],
    ])('aplica %s', (_case, input, expected) => {
      const quotation = aQuotation({ items: [anItem(1)] });

      quotation.applyCommercialConditions(conditions(input));

      expect(quotation.pricingOf(quotation.getItem(1))).toMatchObject(expected);
    });

    it('redondea el precio unitario y la seña a dos decimales', () => {
      const quotation = withQuantity(1, 3, 100000);

      quotation.applyCommercialConditions(conditions({ downPaymentPercentage: 30 }));

      expect(quotation.pricingOf(quotation.getItem(1))).toMatchObject({ unitPrice: 33333.33, totalPrice: 99999.99 });
      expect(quotation.totals().downPaymentAmount).toBe(30000);
    });

    it.each([
      ['un ítem ajeno', [volume(9)], 0, 'El ítem no es de esta cotización.'],
      ['un ítem repetido', [volume(1), volume(1)], 1, 'Cada ítem admite un solo descuento.'],
      ['ajeno y repetido', [volume(1), volume(1), volume(9)], 2, 'El ítem no es de esta cotización.'],
    ])('rechaza %s, antes de revisar el estado', (_case, itemDiscounts, index, message) => {
      const quotation = aQuotation({ status: 'QUOTED', items: [anItem(1)] });

      expect(() => quotation.applyCommercialConditions(conditions({ itemDiscounts }))).toThrow(
        expect.objectContaining({ field: `itemDiscounts[${index}].itemId`, message }),
      );
    });

    it('rechaza una cotización emitida antes de mirar si tiene ítems, sin cambiar nada', () => {
      const quotation = aQuotation({ status: 'QUOTED' });

      expect(() => quotation.applyCommercialConditions(conditions())).toThrow(QuotationNotDraft);
      expect(quotation.getPaymentTerms()).toBeNull();
    });

    it('en un borrador sin ítems, un descuento de ítem se informa antes que la falta de ítems', () => {
      expect(() => aQuotation().applyCommercialConditions(conditions({ itemDiscounts: [volume(1)] }))).toThrow(
        expect.objectContaining({ field: 'itemDiscounts[0].itemId', message: 'El ítem no es de esta cotización.' }),
      );
    });

    it('rechaza un borrador sin ítems', () => {
      expect(() => aQuotation().applyCommercialConditions(conditions())).toThrow(QuotationWithoutItems);
    });
  });

  describe('expire()', () => {
    // Emitida el viernes 20/11/2026 con 7 días hábiles: vence el martes 01/12/2026 (RN29).
    const at = new Date('2026-12-02T03:05:00.000Z');
    const issued = (status: QuotationStatus = 'QUOTED') =>
      aQuotation({ status, details: { quotedAt: '2026-11-20', expiresAt: '2026-12-01' } });

    it.each(['2026-12-02', '2026-12-03'])(
      'pasa a vencida una cotizada cuyo vencimiento es anterior al día (%s) y devuelve el cambio del sistema',
      (today) => {
        const quotation = issued();

        const change = quotation.expire(today, at);

        expect(quotation.getStatus()).toBe('EXPIRED');
        expect(change?.equals(StatusChange.bySystem<QuotationStatus>('QUOTED', 'EXPIRED', at))).toBe(true);
      },
    );

    it.each(['2026-12-01', '2026-11-30'])('no vence el día del vencimiento ni antes (%s)', (today) => {
      const quotation = issued();

      expect(quotation.expire(today, at)).toBeNull();
      expect(quotation.getStatus()).toBe('QUOTED');
    });

    it.each<QuotationStatus>(['DRAFT', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'])(
      'no cambia una cotización %s aunque su vencimiento haya pasado',
      (status) => {
        const quotation = issued(status);

        expect(quotation.expire('2026-12-02', at)).toBeNull();
        expect(quotation.getStatus()).toBe(status);
      },
    );
  });

  describe('award()', () => {
    // COT-123-1 emitida el 04/12/2026 con vencimiento el 11/12/2026 y orden del lunes 14/12/2026 (HU, escenario 1).
    // El ítem 41 vale 87.300,00 (1 unidad, 10 días hábiles); el 42, 12.125,00 por unidad (4 unidades, 5 días hábiles).
    const today = '2026-12-14';
    const at = new Date('2026-12-14T15:00:00.000Z');
    const anAwardableItem = (id: number, materialCost: number, quantity: number, deliveryDays: number) => {
      const created = QuoteItem.create({ ...aNewItem(), quantity, deliveryDays }, catalog);
      return QuoteItem.reconstruct({
        id,
        partId: 1,
        description: created.getDescription(),
        quantity,
        deliveryDays,
        documentIds: [],
        material: {
          materialId: 1,
          presentation: 'Barra',
          unit: 'KG',
          supplierId: 1,
          quantity: 1,
          unitPrice: materialCost,
        },
        ownProcesses: [],
        outsourcedProcesses: [],
        painting: null,
        spareParts: [],
        discount: null,
        lastOwnProcessId: 0,
        lastOutsourcedProcessId: 0,
        lastSparePartId: 0,
      });
    };
    const quoted = (status: QuotationStatus = 'QUOTED', expiresAt = '2026-12-14', withThirdItem = false) =>
      aQuotation({
        status,
        items: [
          anAwardableItem(41, 87300, 1, 10),
          anAwardableItem(42, 48500, 4, 5),
          ...(withThirdItem ? [anAwardableItem(43, 1000, 1, 3)] : []),
        ],
        details: { quotedAt: '2026-12-04', expiresAt },
      });
    const order = (overrides: Partial<PurchaseOrderInput> = {}): PurchaseOrderInput => ({
      type: 'FORMAL',
      number: '4587',
      date: today,
      documentId: '0a0e6b2c-6d3f-4b8e-9c1a-1a2b3c4d5e6f',
      notes: null,
      ...overrides,
    });
    const both = [
      { itemId: 41, agreedUnitPrice: 87300 },
      { itemId: 42, agreedUnitPrice: 12125 },
    ];
    const award = (quotation: Quotation, items = both, orderOverrides: Partial<PurchaseOrderInput> = {}) =>
      quotation.award({ quotationCode: 'COT-123-1', order: order(orderOverrides), items, today, at, userId: 7 });
    const issuesOf = (action: () => unknown) => {
      try {
        action();
      } catch (error) {
        return error instanceof PurchaseOrderInvalid
          ? error.issues
          : [{ field: (error as QuotingValidationError).field, message: (error as Error).message }];
      }
      return [];
    };

    it('adjudica todos los ítems: fija sus precios, suma el total y pasa a AWARDED', () => {
      const quotation = quoted();

      const outcome = award(quotation);

      expect(quotation.getStatus()).toBe('AWARDED');
      expect(outcome.totalAmount).toBe(135800);
      expect(outcome.awards.map((a) => [a.item.getId(), a.agreedUnitPrice, a.agreedTotalPrice])).toEqual([
        [41, 87300, 87300],
        [42, 12125, 48500],
      ]);
      expect(quotation.getItem(42).getAgreedUnitPrice()).toBe(12125);
    });

    it('registra el cambio de estado como del usuario', () => {
      const outcome = award(quoted());

      expect(outcome.change.getFrom()).toBe('QUOTED');
      expect(outcome.change.getTo()).toBe('AWARDED');
      expect(outcome.change.getChangedByUserId()).toBe(7);
      expect(outcome.change.getAt()).toEqual(at);
    });

    it('fija la entrega pactada con la fecha de la orden más el plazo del ítem en días hábiles', () => {
      const outcome = award(quoted());

      expect(outcome.awards.map((a) => [a.item.getId(), a.agreedDeliveryDate])).toEqual([
        [41, '2026-12-28'],
        [42, '2026-12-21'],
      ]);
    });

    it('marca que cada ítem tiene material, para el estado inicial de su orden de trabajo', () => {
      expect(award(quoted()).awards.every((a) => a.hasMaterial)).toBe(true);
    });

    it('con una selección parcial pasa a PARTIALLY_AWARDED y deja los demás ítems sin adjudicar', () => {
      const quotation = quoted('QUOTED', '2026-12-14', true);

      const outcome = award(quotation, [both[0], { itemId: 43, agreedUnitPrice: 1000 }]);

      expect(quotation.getStatus()).toBe('PARTIALLY_AWARDED');
      expect(outcome.change.getTo()).toBe('PARTIALLY_AWARDED');
      expect(outcome.awards).toHaveLength(2);
      expect(quotation.getItem(42).isAwarded()).toBe(false);
      expect(quotation.getItem(42).getAgreedUnitPrice()).toBeNull();
    });

    it('no pide observaciones si el precio pactado es el cotizado', () => {
      expect(() => award(quoted())).not.toThrow();
    });

    it('con un precio ajustado recalcula el total del ítem y el de la orden', () => {
      const quotation = quoted();

      const outcome = award(quotation, [both[0], { itemId: 42, agreedUnitPrice: 12000 }], {
        notes: 'El cliente negoció',
      });

      expect(quotation.getItem(42).getAgreedTotalPrice()).toBe(48000);
      expect(outcome.totalAmount).toBe(135300);
      expect(outcome.order.getNotes()).toBe('El cliente negoció');
    });

    it('un precio ajustado sin observaciones se rechaza y no adjudica nada', () => {
      const quotation = quoted();

      const issues = issuesOf(() => award(quotation, [both[0], { itemId: 42, agreedUnitPrice: 12000 }]));

      expect(issues.map((issue) => issue.field)).toEqual(['notes']);
      expect(quotation.getStatus()).toBe('QUOTED');
      expect(quotation.getItem(41).isAwarded()).toBe(false);
    });

    it('sin ítems se rechaza con el campo items', () => {
      expect(issuesOf(() => award(quoted(), []))).toEqual([
        { field: 'items', message: 'Tiene que adjudicarse al menos un ítem' },
      ]);
    });

    it.each([
      ['inexistente', 999],
      ['de otra cotización', 5],
    ])('un ítem %s se rechaza en su posición', (_label, itemId) => {
      expect(issuesOf(() => award(quoted(), [both[0], { itemId, agreedUnitPrice: 100 }]))).toEqual([
        { field: 'items[1].itemId', message: 'El ítem no es de esta cotización' },
      ]);
    });

    it('un ítem repetido se informa en su segunda aparición', () => {
      expect(issuesOf(() => award(quoted(), [both[0], both[1], both[0]]))).toEqual([
        { field: 'items[2].itemId', message: 'El ítem no es de esta cotización' },
      ]);
    });

    it.each([0, -1, 12.001, Number.NaN])('un precio pactado de %p se rechaza en su posición', (agreedUnitPrice) => {
      expect(issuesOf(() => award(quoted(), [both[0], { itemId: 42, agreedUnitPrice }]))).toEqual([
        { field: 'items[1].agreedUnitPrice', message: 'Tiene que ser un número mayor a 0 (hasta dos decimales)' },
      ]);
    });

    it.each(['DRAFT', 'EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'] as const)(
      'una cotización %s no admite una orden de compra',
      (status) => {
        const quotation = quoted(status);

        expect(() => award(quotation)).toThrow(QuotationNotQuoted);
        expect(quotation.getStatus()).toBe(status);
      },
    );

    it('una cotizada cuyo vencimiento ya pasó se rechaza y sigue cotizada', () => {
      const quotation = quoted('QUOTED', '2026-12-11');

      expect(() => award(quotation)).toThrow(QuotationExpired);
      expect(quotation.getStatus()).toBe('QUOTED');
      expect(quotation.getItem(41).isAwarded()).toBe(false);
    });

    it('el total pactado suma los totales de los ítems adjudicados', () => {
      const quotation = quoted();
      award(quotation);

      expect(quotation.agreedTotalAmount()).toBe(135800);
    });

    it('el total pactado deja afuera los ítems sin adjudicar', () => {
      const quotation = quoted();
      award(quotation, [both[0]]);

      expect(quotation.agreedTotalAmount()).toBe(87300);
    });

    it('el día del vencimiento todavía se puede adjudicar', () => {
      expect(() => award(quoted('QUOTED', today))).not.toThrow();
    });

    it('los datos inválidos de la orden se informan antes que el estado de la cotización', () => {
      expect(() => award(quoted('AWARDED'), both, { number: null })).toThrow(PurchaseOrderInvalid);
    });

    it('el rechazo de un ítem se informa antes que el estado de la cotización', () => {
      expect(() => award(quoted('AWARDED'), [{ itemId: 999, agreedUnitPrice: 1 }])).toThrow(QuotingValidationError);
    });
  });
});
