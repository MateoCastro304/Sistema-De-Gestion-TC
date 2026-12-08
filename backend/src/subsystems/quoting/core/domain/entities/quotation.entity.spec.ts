import { ItemCatalog } from '../ports/catalog-directory.port';
import { Quotation } from './quotation.entity';
import { NewItemProps, QuoteItem } from './quote-item.entity';
import { QuotationNotDraft } from '../errors/quotation-not-draft.error';
import { QuoteItemNotFound } from '../errors/quote-item-not-found.error';

describe('Quotation', () => {
  const catalog: ItemCatalog = {
    materials: [
      { id: 1, name: 'Acero', quality: '1045' },
      { id: 2, name: 'Acero', quality: '1045' },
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
      status: 'DRAFT' | 'QUOTED';
      general: number | null;
      downPayment: number | null;
      items: QuoteItem[];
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
});
