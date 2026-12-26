import { WorkOrder } from './work-order.entity';

describe('WorkOrder', () => {
  const at = new Date('2026-12-14T15:00:00.000Z');
  const aNewOrder = (overrides: Partial<Parameters<typeof WorkOrder.create>[0]> = {}) =>
    WorkOrder.create({
      quoteItemId: 41,
      agreedDeliveryDate: '2026-12-28',
      hasMaterial: true,
      userId: 7,
      at,
      ...overrides,
    });

  describe('create()', () => {
    it('nace sin número, con la fecha de entrega pactada y el ítem al que corresponde', () => {
      const order = aNewOrder();

      expect(order.getId()).toBeNull();
      expect(order.getCode()).toBeNull();
      expect(order.getQuoteItemId()).toBe(41);
      expect(order.getAgreedDeliveryDate()).toBe('2026-12-28');
      expect(order.getCreatedAt()).toEqual(at);
    });

    it('con material cotizado nace pendiente de compra de material', () => {
      expect(aNewOrder({ hasMaterial: true }).getStatus().code).toBe('PENDING_MATERIAL_PURCHASE');
    });

    it('sin material cotizado nace pendiente de construcción', () => {
      expect(aNewOrder({ hasMaterial: false }).getStatus().code).toBe('PENDING_CONSTRUCTION');
    });
  });

  describe('initialChange()', () => {
    it('el historial empieza con su estado inicial, sin estado de partida y a nombre del usuario', () => {
      expect(aNewOrder({ hasMaterial: false }).initialChange()).toEqual({
        from: null,
        to: 'PENDING_CONSTRUCTION',
        at,
        userId: 7,
      });
    });

    it('una orden rehidratada no sabe quién la creó', () => {
      const order = WorkOrder.reconstruct({
        id: 5,
        quoteItemId: 41,
        status: 'IN_CONSTRUCTION',
        agreedDeliveryDate: '2026-12-28',
        createdAt: at,
      });

      expect(() => order.initialChange()).toThrow();
    });
  });

  describe('withId() y codeOf()', () => {
    it('al guardarse recibe su número y su código OT con al menos cuatro dígitos', () => {
      const order = aNewOrder().withId(51);

      expect(order.getId()).toBe(51);
      expect(order.getCode()).toBe('OT-0051');
    });

    it.each([
      [1, 'OT-0001'],
      [9999, 'OT-9999'],
      [10000, 'OT-10000'],
    ])('el número %i da el código %s', (id, code) => {
      expect(WorkOrder.codeOf(id)).toBe(code);
    });
  });
});
