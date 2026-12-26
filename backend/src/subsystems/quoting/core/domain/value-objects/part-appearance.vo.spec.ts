import { PartAppearance, PartAppearanceRecord } from './part-appearance.vo';

describe('PartAppearance', () => {
  type Overrides = {
    quotation?: Partial<PartAppearanceRecord['quotation']>;
    lineage?: PartAppearanceRecord['lineage'];
    root?: Partial<PartAppearanceRecord['root']>;
  };

  const anAppearance = (overrides: Overrides = {}) =>
    PartAppearance.of({
      partId: 1,
      quotation: {
        id: 4,
        code: 'COT-98-2',
        status: 'QUOTED',
        requestNumber: 98,
        sequence: 2,
        quotedAt: '2026-09-30',
        currency: 'USD',
        exchangeRate: 1350,
        notes: null,
        ...overrides.quotation,
      },
      lineage: overrides.lineage ?? [{ itemId: 11, quantity: 10 }],
      root: { position: 1, unitPrice: 41.2, agreedUnitPrice: null, ...overrides.root },
    });

  describe('adjudicación', () => {
    it('está adjudicada solo si el ítem de primer nivel tiene precio pactado', () => {
      expect(anAppearance({ root: { agreedUnitPrice: 40 } }).isAwarded()).toBe(true);
      expect(anAppearance({ root: { agreedUnitPrice: null } }).isAwarded()).toBe(false);
    });
  });

  describe('ítem de primer nivel', () => {
    it('informa su cantidad y su precio unitario', () => {
      const item = anAppearance();

      expect(item.isComponent()).toBe(false);
      expect(item.getItemId()).toBe(11);
      expect(item.getRootItemId()).toBe(11);
      expect(item.getQuantity()).toBe(10);
      expect(item.getUnitPrice()).toBe(41.2);
    });
  });

  describe('componente', () => {
    it('multiplica su cantidad por la de cada conjunto, no tiene precio y toma la posición del primer nivel', () => {
      const component = anAppearance({
        lineage: [
          { itemId: 30, quantity: 2 },
          { itemId: 20, quantity: 5 },
          { itemId: 11, quantity: 3 },
        ],
        root: { position: 4, agreedUnitPrice: 40 },
      });

      expect(component.isComponent()).toBe(true);
      expect(component.getItemId()).toBe(30);
      expect(component.getRootItemId()).toBe(11);
      expect(component.getQuantity()).toBe(30);
      expect(component.getUnitPrice()).toBeNull();
      expect(component.getItemPosition()).toBe(4);
      expect(component.isAwarded()).toBe(true);
    });
  });

  describe('orden', () => {
    const sorted = (appearances: PartAppearance[]) => [...appearances].sort((a, b) => a.compareTo(b));

    it('va de la fecha de cotización más reciente a la más antigua', () => {
      const older = anAppearance({ quotation: { code: 'vieja', quotedAt: '2026-09-30' } });
      const newer = anAppearance({ quotation: { code: 'nueva', quotedAt: '2026-11-12' } });

      expect(sorted([older, newer]).map((each) => each.getQuotation().code)).toEqual(['nueva', 'vieja']);
    });

    it('a igual fecha, primero la solicitud de número más alto y después la cotización de orden más alto', () => {
      const low = anAppearance({ quotation: { code: 'COT-98-1', requestNumber: 98, sequence: 1 } });
      const high = anAppearance({ quotation: { code: 'COT-98-2', requestNumber: 98, sequence: 2 } });
      const otherRequest = anAppearance({ quotation: { code: 'COT-120-1', requestNumber: 120, sequence: 1 } });

      expect(sorted([low, high, otherRequest]).map((each) => each.getQuotation().code)).toEqual([
        'COT-120-1',
        'COT-98-2',
        'COT-98-1',
      ]);
    });

    it('dentro de una cotización, va por posición del ítem de primer nivel y después por ítem', () => {
      const second = anAppearance({ lineage: [{ itemId: 12, quantity: 1 }], root: { position: 2 } });
      const firstB = anAppearance({
        lineage: [
          { itemId: 41, quantity: 1 },
          { itemId: 10, quantity: 1 },
        ],
      });
      const firstA = anAppearance({
        lineage: [
          { itemId: 40, quantity: 1 },
          { itemId: 10, quantity: 1 },
        ],
      });

      expect(sorted([second, firstB, firstA]).map((each) => each.getItemId())).toEqual([40, 41, 12]);
    });
  });
});
