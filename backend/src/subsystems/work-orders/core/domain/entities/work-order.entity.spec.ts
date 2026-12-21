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
