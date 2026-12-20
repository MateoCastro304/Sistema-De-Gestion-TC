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
    it('cuenta los días corridos desde la entrega pactada y conserva el estado', () => {
      const workOrder = aWorkOrder({ delayedAt: MARKED_AT });

      expect(workOrder.delayDays(TODAY)).toBe(2);
      expect(workOrder.getStatus().code).toBe('IN_CONSTRUCTION');
    });

    it('es 0 sin la marca cuando la entrega es hoy', () => {
      expect(aWorkOrder({ agreedDeliveryDate: TODAY }).delayDays(TODAY)).toBe(0);
    });

    it('no la considera demorada sin la marca, aunque la entrega ya haya pasado', () => {
      const workOrder = aWorkOrder();

      expect(workOrder.isDelayed()).toBe(false);
      expect(workOrder.delayDays(TODAY)).toBe(0);
    });
  });
});
