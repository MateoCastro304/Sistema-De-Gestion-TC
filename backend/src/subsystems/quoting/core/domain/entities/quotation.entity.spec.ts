import { aDraftDetails } from '../../../infrastructure/persistence/in-memory/quotation-details';
import { ItemCatalog } from '../ports/catalog-directory.port';
import { Quotation, QuotationDetails, QuotationStatus } from './quotation.entity';
import { StatusChange } from '../value-objects/status-change.vo';
import { NewItemProps, QuoteItem } from './quote-item.entity';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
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
    const issuable = (overrides: Parameters<typeof aQuotation>[0] = {}) =>
      aQuotation({ items: [anItem(1)], paymentTerms: '50 % anticipo', ...overrides });

    it('pasa a cotizada, registra la fecha y fija el vencimiento en días hábiles (RN29)', () => {
      const quotation = issuable();

      quotation.issue('2026-11-20');

      expect(quotation.getStatus()).toBe('QUOTED');
      expect(quotation.getQuotedAt()).toBe('2026-11-20');
      expect(quotation.getExpiresAt()).toBe('2026-12-01');
      expect(quotation.getExchangeRate()).toBe(1050);
    });

    it('el precio final es la suma de los precios totales de los ítems con sus descuentos (RN25)', () => {
      const quotation = issuable({ items: [anItem(1, 100000), anItem(2, 50000)], general: 10 });

      quotation.issue('2026-11-20');

      const expected = quotation.getItems().reduce((total, item) => total + quotation.pricingOf(item).totalPrice, 0);
      expect(quotation.totals().finalPrice).toBeCloseTo(expected, 2);
    });

    it('rechaza una cotización sin ítems', () => {
      expect(() => issuable({ items: [] }).issue('2026-11-20')).toThrow(QuotationWithoutItems);
    });

    it('rechaza una cotización sin condición de pago', () => {
      const quotation = issuable({ paymentTerms: null });

      expect(() => quotation.issue('2026-11-20')).toThrow(PaymentTermsRequired);
      expect(quotation.getStatus()).toBe('DRAFT');
    });

    it('sin ítems y sin condición de pago, prevalece la falta de ítems', () => {
      const quotation = aQuotation({ items: [], paymentTerms: null });

      expect(() => quotation.issue('2026-11-20')).toThrow(QuotationWithoutItems);
    });

    it('rechaza emitir otra vez y no cambia las fechas', () => {
      const quotation = issuable({
        status: 'QUOTED',
        paymentTerms: 'x',
        details: { quotedAt: '2026-11-01', expiresAt: '2026-11-10' },
      });

      expect(() => quotation.issue('2026-11-20')).toThrow(QuotationNotDraft);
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
});
