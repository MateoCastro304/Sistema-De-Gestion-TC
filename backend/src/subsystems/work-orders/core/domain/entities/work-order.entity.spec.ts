import { WorkOrderStatusChange } from '../value-objects/work-order-status-change.vo';
import type { WorkOrderStatusCode } from '../value-objects/work-order-status.vo';
import { WorkOrder, WorkOrderSnapshot } from './work-order.entity';

const TODAY = '2026-12-23';
const MARKED_AT = new Date('2026-12-22T03:05:00.000Z');

const aWorkOrder = (overrides: Partial<WorkOrderSnapshot> = {}): WorkOrder =>
  WorkOrder.reconstruct({
    id: 31,
    quoteItemId: 42,
    status: 'IN_CONSTRUCTION',
    agreedDeliveryDate: '2026-12-21',
    delayedAt: null,
    frozenAt: null,
    createdAt: new Date('2026-12-14T13:20:00.000Z'),
    ...overrides,
  });

const OPEN: WorkOrderStatusCode[] = [
  'PENDING_MATERIAL_PURCHASE',
  'MATERIAL_ORDERED',
  'PENDING_CONSTRUCTION',
  'IN_CONSTRUCTION',
];
const NOT_OPEN: WorkOrderStatusCode[] = ['FINISHED', 'DELIVERED', 'INVOICED', 'CANCELLED'];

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
      expect(aNewOrder({ hasMaterial: false }).initialChange()).toEqual(
        WorkOrderStatusChange.creation('PENDING_CONSTRUCTION', 7, at),
      );
    });

    it('una orden rehidratada no sabe quién la creó', () => {
      const order = aWorkOrder();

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

  describe('markDelayed', () => {
    it('marca una orden abierta cuya entrega pactada ya pasó, sin cambiar su estado', () => {
      const workOrder = aWorkOrder();

      expect(workOrder.markDelayed('2026-12-22', MARKED_AT)).toBe(true);
      expect(workOrder.getDelayedAt()).toEqual(MARKED_AT);
      expect(workOrder.getStatus().code).toBe('IN_CONSTRUCTION');
    });

    it('no marca el día de la entrega pactada', () => {
      const workOrder = aWorkOrder();

      expect(workOrder.markDelayed('2026-12-21', MARKED_AT)).toBe(false);
      expect(workOrder.getDelayedAt()).toBeNull();
    });

    it.each(NOT_OPEN)('no marca una orden en %s', (status) => {
      const workOrder = aWorkOrder({ status });

      expect(workOrder.markDelayed(TODAY, MARKED_AT)).toBe(false);
      expect(workOrder.getDelayedAt()).toBeNull();
    });

    it('no vuelve a marcar una ya marcada: conserva la primera fecha', () => {
      const workOrder = aWorkOrder({ delayedAt: MARKED_AT });

      expect(workOrder.markDelayed(TODAY, new Date('2026-12-23T03:05:00.000Z'))).toBe(false);
      expect(workOrder.getDelayedAt()).toEqual(MARKED_AT);
    });
  });

  describe('countsAsDelayed', () => {
    it.each(OPEN)('cuenta como demorada con la marca en %s', (status) => {
      expect(aWorkOrder({ status, delayedAt: MARKED_AT }).countsAsDelayed()).toBe(true);
    });

    it.each(NOT_OPEN)('no cuenta como demorada con la marca en %s, aunque la conserva', (status) => {
      const workOrder = aWorkOrder({ status, delayedAt: MARKED_AT });

      expect(workOrder.isDelayed()).toBe(true);
      expect(workOrder.countsAsDelayed()).toBe(false);
    });
  });

  describe('delayDays', () => {
    const dateOf = (instant: Date): string => instant.toISOString().slice(0, 10);
    const LATER = '2027-01-10';
    const FROZEN_AT = new Date('2026-12-23T15:00:00.000Z');

    it.each(OPEN)('cuenta los días corridos hasta hoy en %s y conserva el estado', (status) => {
      const workOrder = aWorkOrder({ status, delayedAt: MARKED_AT });

      expect(workOrder.delayDays(TODAY, dateOf)).toBe(2);
      expect(workOrder.getStatus().code).toBe(status);
    });

    it.each(NOT_OPEN)('en %s deja de contar en la fecha del corte', (status) => {
      const workOrder = aWorkOrder({ status, delayedAt: MARKED_AT, frozenAt: FROZEN_AT });

      expect(workOrder.delayDays(LATER, dateOf)).toBe(2);
    });

    it('es 0 sin la marca cuando la entrega es hoy', () => {
      expect(aWorkOrder({ agreedDeliveryDate: TODAY }).delayDays(TODAY, dateOf)).toBe(0);
    });

    it('no la considera demorada sin la marca, aunque la entrega ya haya pasado', () => {
      const workOrder = aWorkOrder();

      expect(workOrder.isDelayed()).toBe(false);
      expect(workOrder.delayDays(TODAY, dateOf)).toBe(0);
    });

    it('es 0 en una orden cerrada sin la marca, aunque no tenga el cambio en el historial', () => {
      expect(aWorkOrder({ status: 'CANCELLED' }).delayDays(LATER, dateOf)).toBe(0);
    });

    it('falla si está cerrada con la marca y el historial no dice cuándo se cerró', () => {
      const workOrder = aWorkOrder({ status: 'DELIVERED', delayedAt: MARKED_AT });

      expect(() => workOrder.delayDays(LATER, dateOf)).toThrow('historial');
    });
  });
});
